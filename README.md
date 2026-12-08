# StudySpark RAG – Document-Based Study Assistant

StudySpark RAG is a document-based study assistant that allows users to upload PDF documents and ask questions about their content. It uses **Retrieval-Augmented Generation (RAG)** to retrieve relevant information from uploaded documents and generate accurate, context-grounded answers.

The application combines semantic search, keyword-based retrieval, embeddings, and a Large Language Model (LLM) to help students understand and study their documents more effectively.

## 🚀 Live Demo

**[StudySpark RAG – Open Application](https://studyspark-rag.vercel.app/)**

## ✨ Features

- **PDF Upload:** Upload PDF documents for processing.
- **Text Extraction:** Extract readable text from uploaded PDFs.
- **Document Chunking:** Split extracted text into smaller chunks for efficient retrieval.
- **Embedding Generation:** Generate vector embeddings using a Hugging Face sentence-transformer model.
- **Hybrid Retrieval:** Combine semantic similarity and keyword matching to find relevant document chunks.
- **AI-Powered Answers:** Generate responses using the Groq API and retrieved document context.
- **Source References:** Display the source documents used to generate answers.
- **Persistent Storage:** Store uploaded documents, chunks, and embeddings using Supabase.
- **Unsupported Question Handling:** Inform users when the uploaded documents do not contain the requested information.
- **Markdown Rendering:** Display answers with formatted headings, paragraphs, bullet points, and bold text.
- **Document Management:** View and delete uploaded documents.

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| LLM API | Groq API |
| LLM Model | openai/gpt-oss-120b |
| Embeddings | Hugging Face Transformers.js |
| Embedding Model | Xenova/all-MiniLM-L6-v2 |
| PDF Processing | pdf-parse |
| Text Chunking | LangChain Text Splitters |
| Database | Supabase PostgreSQL |
| Vector Storage | Supabase PostgreSQL (pgvector-compatible embedding storage) |
| Deployment | Vercel |
| Markdown Rendering | React Markdown |

## 🏗️ System Architecture

The application follows a Retrieval-Augmented Generation (RAG) pipeline.

### 1. Document Upload and Processing

1. The user uploads a PDF document.
2. The application extracts text using `pdf-parse`.
3. Extracted text is divided into smaller chunks using LangChain Text Splitters.
4. Each chunk is converted into a numerical vector embedding using `all-MiniLM-L6-v2`.
5. Document details, chunks, and embeddings are stored in Supabase.
6. The original PDF is stored in Supabase Storage.

### 2. Question Answering and Retrieval

1. The user enters a question.
2. The question is converted into an embedding.
3. The system compares the question embedding with stored document embeddings using cosine similarity.
4. Keyword matching is combined with semantic similarity to rank relevant chunks.
5. The most relevant chunks are selected and passed to the LLM as context.
6. Groq generates an answer using the retrieved document information.
7. The answer and source document names are displayed in the chat interface.

### RAG Workflow

```text
             PDF Upload
                  |
                  v
          Text Extraction
                  |
                  v
          Text Chunking
                  |
                  v
        Embedding Generation
                  |
                  v
          Supabase Storage
                  |
                  |
             User Question
                  |
                  v
        Question Embedding
                  |
                  v
         Hybrid Retrieval
                  |
                  v
       Relevant Document Chunks
                  |
                  v
          RAG Prompt Creation
                  |
                  v
             Groq LLM
                  |
                  v
          Generated Answer
                  |
                  v
       Answer + Source Documents
```

## 🧠 Retrieval Strategy

StudySpark RAG uses a hybrid retrieval approach combining:

- **Semantic Similarity:** Uses cosine similarity between question and document embeddings to identify contextually relevant content.
- **Keyword Matching:** Identifies matching keywords between the question and document chunks.

The combined retrieval score is calculated as:

```text
Final Score = (0.7 × Semantic Similarity)
            + (0.3 × Keyword Score)
```

The highest-ranked relevant chunks are selected and passed to the language model.

## 🔐 Prompt Engineering

The RAG prompt is designed to keep answers grounded in uploaded documents.

Key instructions include:

- Answer using only the retrieved document context.
- Do not invent or assume information.
- Explain concepts in simple, student-friendly language.
- Organize answers using headings and bullet points when appropriate.
- If the information is unavailable, respond with:

> I couldn't find this information in the uploaded documents.

## 📁 Project Structure

```text
studyspark/
│
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts
│   │   └── upload/
│   │       └── route.ts
│   │
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
│
├── lib/
│   ├── chunking.ts
│   ├── document-processor.ts
│   ├── embeddings.ts
│   ├── pdf.ts
│   ├── rag-chain.ts
│   ├── rag-prompt.ts
│   ├── retrieval.ts
│   ├── supabase.ts
│   └── supabase-documents.ts
│
├── public/
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js 22 or later
- npm
- Supabase account
- Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/SnehaV-15/studyspark.git
```

### 2. Navigate to the Project Directory

```bash
cd studyspark
```

### 3. Switch to the RAG Branch

```bash
git checkout rag-document-assistant
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
GROQ_API_KEY=your_groq_api_key

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url

SUPABASE_SECRET_KEY=your_supabase_secret_key
```

Replace the placeholder values with your actual credentials.

**Important:** Never commit `.env.local` or expose API keys in your source code.

### 6. Configure Supabase

Configure your Supabase project with:

- PostgreSQL database tables for document metadata and document chunks.
- A `study-documents` Storage bucket for uploaded PDF files.
- Vector embedding storage compatible with the embedding model's 384-dimensional output.

The application expects the document metadata and chunk records to be linked so that uploaded documents can be retrieved and deleted correctly.

Use the database structure and storage configuration from the project when setting up a new Supabase instance.

### 7. Run the Development Server

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

### 8. Build for Production

```bash
npm run build
```

## ☁️ Deployment

The application is deployed using **Vercel**.

Live URL:

https://studyspark-rag.vercel.app/

Deployment configuration:

1. Connect the GitHub repository to Vercel.
2. Select the `rag-document-assistant` branch.
3. Configure the required environment variables.
4. Deploy the application.
5. Verify PDF upload and question-answering functionality.

## 🔮 Future Enhancements

- Support for additional document formats such as DOCX and TXT.
- Conversation history and chat management.
- Improved document-level filtering.
- More advanced vector search using database-side similarity queries.
- User authentication and individual document workspaces.
- Document summarization and automatic question generation.
- Improved retrieval and response evaluation.

---

## 📄 License

This project is developed for educational and learning purposes.
