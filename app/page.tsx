"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
}

interface UploadedDocument {
  fileName: string;
  chunksCreated: number;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function loadDocuments() {
    try {
      const response = await fetch("/api/upload");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load documents.");
      }

      setDocuments(data.documents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load documents."
      );
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function uploadDocument() {
    if (!file) {
      setError("Please select a PDF first.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      await loadDocuments();

      setFile(null);
      setMessages([]);

      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload PDF."
      );
    } finally {
      setUploading(false);
    }
  }

  async function deleteDocument(fileName: string) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}"?`
    );

    if (!confirmed) return;

    setDeleting(fileName);
    setError("");

    try {
      const response = await fetch(
        `/api/upload?fileName=${encodeURIComponent(fileName)}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete document.");
      }

      await loadDocuments();
      setMessages([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete document."
      );
    } finally {
      setDeleting(null);
    }
  }

  async function askQuestion() {
    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      { role: "user", content: userQuestion },
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: userQuestion }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to get an answer.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-4xl px-5 py-12">

        <header className="mb-10 text-center">
          <div className="mb-3 text-4xl">📚</div>
          <h1 className="text-4xl font-bold tracking-tight">
            StudySpark RAG
          </h1>
          <p className="mt-3 text-slate-400">
            Upload your study materials and ask questions
            based on your documents.
          </p>
        </header>

        {/* Upload Section */}
        <section className="mb-8 rounded-2xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">
            Upload Study Document
          </h2>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null);
              setError("");
            }}
            className="block w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300"
          />

          {file && (
            <p className="mt-3 text-sm text-slate-400">
              Selected: {file.name}
            </p>
          )}

          <button
            onClick={uploadDocument}
            disabled={!file || uploading}
            className="mt-4 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Processing Document..." : "Upload PDF"}
          </button>
        </section>

        {/* Uploaded Documents */}
        <section className="mb-8 rounded-2xl border border-slate-700 bg-slate-900 p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              My Uploaded Documents
            </h2>
            <span className="rounded-full bg-indigo-600/20 px-3 py-1 text-sm text-indigo-300">
              {documents.length} PDFs
            </span>
          </div>

          {documents.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No documents uploaded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {documents.map((document) => (
                <div
                  key={document.fileName}
                  className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div className="min-w-0">
                      <p className="break-all text-sm font-medium text-white">
                        {document.fileName}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {document.chunksCreated} chunks processed
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteDocument(document.fileName)}
                    disabled={deleting !== null}
                    className="rounded-lg border border-red-500/30 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deleting === document.fileName
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Chat Section */}
        <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">
            Ask Your Documents
          </h2>

          <div className="mb-5 min-h-48 space-y-4">
            {messages.length === 0 && (
              <p className="py-12 text-center text-slate-500">
                Upload a PDF to get started with your questions.
              </p>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`rounded-xl p-4 ${
                  message.role === "user"
                    ? "ml-8 bg-indigo-600/20"
                    : "mr-8 bg-slate-800"
                }`}
              >
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {message.role === "user" ? "You" : "StudySpark"}
                </p>

               <div className="text-sm leading-7 text-slate-100 [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:font-semibold [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_strong]:font-bold [&_hr]:my-4 [&_hr]:border-slate-700">
  <ReactMarkdown>{message.content}</ReactMarkdown>
</div>

                {message.sources && message.sources.length > 0 && (
                  <div className="mt-4 border-t border-slate-700 pt-3">
                    <p className="mb-1 text-xs font-semibold text-slate-400">
                      Source documents
                    </p>
                    {message.sources.map((source, i) => (
                      <p key={i} className="text-xs text-indigo-300">
                        • {source}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="rounded-xl bg-slate-800 p-4 text-sm text-indigo-300">
                StudySpark is searching your documents and preparing an answer...
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  askQuestion();
                }
              }}
              placeholder="Ask a question about your uploaded PDFs..."
              maxLength={2000}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-indigo-500"
            />

            <button
              onClick={askQuestion}
              disabled={
                documents.length === 0 || !question.trim() || loading
              }
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ask
            </button>
          </div>

          {documents.length === 0 && (
            <p className="mt-3 text-xs text-slate-500">
              Upload a document before asking questions.
            </p>
          )}
        </section>

        {error && (
          <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <footer className="mt-10 text-center text-sm text-slate-500">
          Powered by Groq, Transformers.js and RAG
        </footer>

      </div>
    </main>
  );
}
