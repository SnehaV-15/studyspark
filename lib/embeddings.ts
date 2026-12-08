
import { pipeline, env } from "@huggingface/transformers";

type EmbeddingPipeline = (
  text: string,
  options: {
    pooling: "mean";
    normalize: boolean;
  }
) => Promise<{ data: Float32Array | number[] }>;

// Use Vercel's writable temporary directory for model caching.
env.useBrowserCache = false;
env.useFSCache = true;
env.cacheDir = "/tmp/transformers-cache";

let extractor: EmbeddingPipeline | null = null;

async function getExtractor(): Promise<EmbeddingPipeline> {
  if (!extractor) {
    const model = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );

    extractor = model as unknown as EmbeddingPipeline;
  }

  return extractor;
}

export async function generateEmbedding(
  text: string
): Promise<number[]> {
  if (!text.trim()) {
    throw new Error("Cannot generate an embedding for empty text.");
  }

  const model = await getExtractor();

  const result = await model(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(result.data);
}
