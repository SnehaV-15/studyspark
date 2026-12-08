
import type { DocumentChunk } from "./document-processor";

const MAX_CONTEXT_CHARS = 6000;

export function buildRAGPrompt(
  question: string,
  chunks: DocumentChunk[]
): string {
  let context = "";
  let remainingChars = MAX_CONTEXT_CHARS;

  for (let i = 0; i < chunks.length; i++) {
    const sourceHeader = `[Source ${i + 1}: ${chunks[i].source}]\n`;
    const separator = context ? "\n\n" : "";
    const availableChars =
      remainingChars - separator.length - sourceHeader.length;

    if (availableChars <= 0) break;

    const content = chunks[i].content.slice(0, availableChars);

    context += separator + sourceHeader + content;
    remainingChars -= separator.length + sourceHeader.length + content.length;

    if (content.length < chunks[i].content.length) break;
  }

  return `
You are StudySpark RAG, a document-based study assistant.

Answer the user's question using ONLY the provided document context.

RULES:
1. Do not use outside knowledge.
2. Do not invent facts or information.
3. If the answer is not available in the context, clearly say:
   "I couldn't find this information in the uploaded documents."
4. Explain concepts in simple, student-friendly language.
5. Organize answers using headings or bullet points when appropriate.
6. Do not repeatedly mention source filenames or source numbers inside the answer. Source documents will be displayed separately by the application.
7. Be accurate and relevant. Avoid unnecessary information.
8. If the context is incomplete, do not guess missing details.

DOCUMENT CONTEXT:
${context}

USER QUESTION:
${question}

ANSWER:
`;
}
