
import Groq from "groq-sdk";
import type { DocumentChunk } from "./document-processor";
import { retrieveRelevantChunks } from "./retrieval";
import { buildRAGPrompt } from "./rag-prompt";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function answerQuestion(
  question: string,
  documents: DocumentChunk[]
): Promise<{ answer: string; sources: string[] }> {
  const relevantChunks = await retrieveRelevantChunks(
    question,
    documents,
    5
  );


  if (relevantChunks.length === 0) {
    return {
      answer: "I couldn't find this information in the uploaded documents.",
      sources: [],
    };
  }

  const prompt = buildRAGPrompt(question, relevantChunks);

  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    messages: [
      {
        role: "system",
        content:
          "You are StudySpark RAG, a reliable document-grounded study assistant. Follow the user's supplied document context strictly. Never invent information.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.2,
    max_completion_tokens: 1500,
  });

  const answer =
    completion.choices[0]?.message?.content ??
    "I couldn't generate an answer. Please try again.";

  const sources = [
    ...new Set(relevantChunks.map((chunk) => chunk.source)),
  ];

  return { answer, sources };
}
