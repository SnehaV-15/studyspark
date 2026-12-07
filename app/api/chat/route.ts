
import { NextRequest } from "next/server";
import { answerQuestion } from "@/lib/rag-chain";
import { getAllDocumentChunks } from "@/lib/supabase-documents";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const question = body.question;

    if (typeof question !== "string" || !question.trim()) {
      return Response.json(
        { error: "Please enter a question." },
        { status: 400 }
      );
    }

    if (question.length > 2000) {
      return Response.json(
        { error: "Question cannot exceed 2,000 characters." },
        { status: 400 }
      );
    }

    const documents = await getAllDocumentChunks();

    if (documents.length === 0) {
      return Response.json(
        { error: "Please upload a document before asking questions." },
        { status: 404 }
      );
    }

    const result = await answerQuestion(question, documents);

    return Response.json(result);
  } catch (error) {
    console.error("RAG chat error:", error);

    return Response.json(
      { error: "Unable to answer your question. Please try again." },
      { status: 500 }
    );
  }
}
