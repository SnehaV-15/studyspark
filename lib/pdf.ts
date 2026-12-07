
import pdf from "pdf-parse";

export async function extractTextFromPDF(
  file: File
): Promise<string> {
  if (file.type !== "application/pdf") {
    throw new Error("Please upload a PDF file.");
  }

  if (file.size === 0) {
    throw new Error("The uploaded PDF is empty.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await pdf(buffer);
    const text = result.text.trim();

    if (!text) {
      throw new Error(
        "No readable text found. The PDF may be empty or contain scanned images."
      );
    }

    return text;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("No readable text")) {
      throw error;
    }

    console.error("PDF extraction error:", error);

    throw new Error(
      "Unable to read this PDF. Please upload a valid PDF file."
    );
  }
}
