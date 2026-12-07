
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 800,
  chunkOverlap: 150,
});

export async function splitIntoChunks(text: string): Promise<string[]> {
  if (!text.trim()) {
    throw new Error("Cannot split empty document text.");
  }

  const chunks = await splitter.splitText(text);

  return chunks.filter((chunk) => chunk.trim().length > 0);
}
