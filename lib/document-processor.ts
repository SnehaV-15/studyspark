
import { splitIntoChunks } from "./chunking";
import { generateEmbedding } from "./embeddings";

export interface DocumentChunk {
  id: string;
  content: string;
  embedding: number[];
  source: string;
}

export async function processDocument(
  text: string,
  source: string
): Promise<DocumentChunk[]> {
  const chunks = await splitIntoChunks(text);

  const processedChunks: DocumentChunk[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(chunks[i]);

    processedChunks.push({
      id: `${source}-${i}`,
      content: chunks[i],
      embedding,
      source,
    });
  }

  return processedChunks;
}
