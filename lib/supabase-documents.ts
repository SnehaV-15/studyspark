
import { supabase } from "./supabase";
import type { DocumentChunk } from "./document-processor";

interface StoredChunk {
  id: string;
  content: string;
  embedding: number[];
  chunk_index: number;
  documents: {
    file_name: string;
  };
}

export async function getAllDocumentChunks(): Promise<DocumentChunk[]> {
  const { data, error } = await supabase
    .from("document_chunks")
    .select(`
      id,
      content,
      embedding,
      chunk_index,
      documents!inner(file_name)
    `)
    .order("chunk_index", { ascending: true });

  if (error) {
    console.error("Supabase retrieval error:", error);
    throw new Error("Unable to retrieve document chunks.");
  }

  return (data as unknown as StoredChunk[]).map((chunk) => ({
    id: chunk.id,
    content: chunk.content,
    embedding:
      typeof chunk.embedding === "string"
        ? JSON.parse(chunk.embedding)
        : chunk.embedding,
    source: chunk.documents.file_name,
  }));
}
