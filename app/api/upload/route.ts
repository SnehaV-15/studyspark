
import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { processDocument } from "@/lib/document-processor";
import { extractTextFromPDF } from "@/lib/pdf";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const BUCKET_NAME = "study-documents";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("documents")
      .select("id, file_name, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const documents = await Promise.all(
      (data ?? []).map(async (document) => {
        const { count, error: countError } = await supabase
          .from("document_chunks")
          .select("*", { count: "exact", head: true })
          .eq("document_id", document.id);

        if (countError) throw countError;

        return {
          fileName: document.file_name,
          chunksCreated: count ?? 0,
        };
      })
    );

    return Response.json({ documents });
  } catch (error) {
    console.error("Document listing error:", error);

    return Response.json(
      { error: "Unable to retrieve documents." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let uploadedStoragePath: string | null = null;
  let documentId: string | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return Response.json(
        { error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return Response.json(
        { error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return Response.json(
        { error: "The uploaded PDF is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return Response.json(
        { error: "PDF size cannot exceed 10 MB." },
        { status: 400 }
      );
    }

    const { data: existingDocument, error: lookupError } =
      await supabase
        .from("documents")
        .select("id")
        .eq("file_name", file.name)
        .maybeSingle();

    if (lookupError) throw lookupError;

    if (existingDocument) {
      return Response.json(
        { error: "This document has already been uploaded." },
        { status: 409 }
      );
    }

    const text = await extractTextFromPDF(file);
    const chunks = await processDocument(text, file.name);

    const storagePath = `${crypto.randomUUID()}.pdf`;

    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (storageError) throw storageError;

    uploadedStoragePath = storagePath;

    const { data: insertedDocument, error: insertError } =
      await supabase
        .from("documents")
        .insert({
          file_name: file.name,
          storage_path: storagePath,
        })
        .select("id")
        .single();

    if (insertError) throw insertError;

    documentId = insertedDocument.id;

    const chunkRows = chunks.map((chunk, index) => ({
      document_id: documentId,
      chunk_index: index,
      content: chunk.content,
      embedding: `[${chunk.embedding.join(",")}]`,
    }));

    const { error: chunkError } = await supabase
      .from("document_chunks")
      .insert(chunkRows);

    if (chunkError) throw chunkError;

    return Response.json({
      message: "Document uploaded and processed successfully!",
      fileName: file.name,
      chunksCreated: chunks.length,
    });
  } catch (error) {
    console.error("PDF upload error:", error);

    // Clean up partial uploads if a later operation fails.
    if (documentId) {
      await supabase
        .from("documents")
        .delete()
        .eq("id", documentId);
    }

    if (uploadedStoragePath) {
      await supabase.storage
        .from(BUCKET_NAME)
        .remove([uploadedStoragePath]);
    }

    return Response.json(
      { error: "Unable to process the PDF. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const fileName = request.nextUrl.searchParams.get("fileName");

    if (!fileName?.trim()) {
      return Response.json(
        { error: "Please provide a document filename." },
        { status: 400 }
      );
    }

    const { data: document, error: lookupError } = await supabase
      .from("documents")
      .select("id, storage_path")
      .eq("file_name", fileName)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!document) {
      return Response.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await supabase
      .from("documents")
      .delete()
      .eq("id", document.id);

    if (deleteError) throw deleteError;

    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([document.storage_path]);

    if (storageError) {
      console.error("Storage cleanup error:", storageError);
    }

    return Response.json({
      message: "Document deleted successfully!",
      fileName,
    });
  } catch (error) {
    console.error("Document deletion error:", error);

    return Response.json(
      { error: "Unable to delete the document." },
      { status: 500 }
    );
  }
}
