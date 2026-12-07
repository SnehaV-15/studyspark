
import type { DocumentChunk } from "./document-processor";
import { generateEmbedding } from "./embeddings";

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    throw new Error("Embedding dimensions do not match.");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }

  if (magnitudeA === 0 || magnitudeB === 0) return 0;

  return dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

function keywordScore(question: string, content: string): number {
  const keywords = question
    .toLowerCase()
    .split(/\W+/)
    .filter((word) => word.length > 3);

  if (keywords.length === 0) return 0;

  const lowerContent = content.toLowerCase();

  const matched = keywords.filter((word) =>
    lowerContent.includes(word)
  );

  return matched.length / keywords.length;
}

export async function retrieveRelevantChunks(
  question: string,
  documents: DocumentChunk[],
  topK: number = 5
): Promise<DocumentChunk[]> {
  if (!question.trim()) {
    throw new Error("Please enter a question.");
  }

  if (documents.length === 0) return [];

  const questionEmbedding = await generateEmbedding(question);

  const rankedDocuments = documents
    .map((document) => {
      const semantic = cosineSimilarity(
        questionEmbedding,
        document.embedding
      );

      const keyword = keywordScore(question, document.content);

      const score = semantic * 0.7 + keyword * 0.3;

      return { document, score, semantic, keyword };
    })
    .sort((a, b) => b.score - a.score);

  const isListQuestion =
    /\b(all|every|list|four|three|five|types|models)\b/i.test(question);

  const perDocumentLimit = isListQuestion ? 10 : 2;
  const maxTotalChunks = 10;

  const selectedChunks: typeof rankedDocuments = [];
  const sourceCounts = new Map<string, number>();

  for (const item of rankedDocuments) {
    const source = item.document.source;
    const currentCount = sourceCounts.get(source) ?? 0;

    if (currentCount >= perDocumentLimit) continue;

    selectedChunks.push(item);
    sourceCounts.set(source, currentCount + 1);

    if (selectedChunks.length >= maxTotalChunks) break;
  }

  console.log(
    "Balanced retrieval:",
    selectedChunks.map((item) => ({
      source: item.document.source,
      score: item.score.toFixed(4),
    }))
  );

  return selectedChunks.map((item) => item.document);
}
