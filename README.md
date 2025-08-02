ReqSynth: Context-Enriched Requirements Understanding in Software Systems
Overview
ReqSynth is a Retrieval-Augmented Generation (RAG) based question-answering system designed to interpret dense Software Requirements Specification (SRS) documents. This project addresses the limitations of standard Large Language Models (LLMs) when dealing with extensive, long-form technical documents by providing a context-enriched pipeline.

The system allows users to upload a PDF of an SRS document and ask questions about its content. By intelligently retrieving relevant information from the document and providing it as context to a powerful LLM, ReqSynth delivers accurate, factual, and hallucination-free answers.

Features
PDF Ingestion: Easily upload SRS documents in PDF format for processing.

Intelligent Document Chunking: Utilizes a recursive character text splitter to break down documents into semantically coherent chunks.

Semantic Search: Leverages the BAAI/bge-small-en-v1.5 embedding model and a ChromaDB vector store for efficient retrieval of relevant document context.

LLM-Powered Answers: Integrates with the LLaMA-3 70B model via the low-latency Groq API to generate precise answers based on retrieved context.

Full-Stack Application: A robust architecture with a Python-based FastAPI backend and a responsive React.js frontend.

Evaluation Module: A built-in system for generating QA pairs and benchmarking the RAG pipeline's performance.

Architecture
The system follows a classic Retrieval-Augmented Generation (RAG) pipeline.

Document Processing: An uploaded PDF is loaded and split into text chunks.

Vectorization: Each chunk is converted into a vector embedding using a sentence transformer model.

Vector Store: These embeddings are stored in a ChromaDB vector database.

Querying: When a user asks a question, the query is embedded and used to retrieve the most relevant chunks from the database.

Generation: The retrieved chunks and the user's question are passed to the LLaMA-3 LLM to generate a final answer.

Technology Stack
Backend
Python: The primary programming language.

FastAPI: A modern, fast web framework for building the API endpoints.

LangChain: A framework for building LLM applications, used for document loading, splitting, and vector store integration.

Groq API: Provides high-speed access to the LLaMA-3 70B language model.

ChromaDB: An open-source, lightweight vector database for storing and searching embeddings.

Pydantic: Used for data validation in the API.

Frontend
React.js: A JavaScript library for building the user interface.

HTML/CSS: For structuring and styling the web application.

Getting Started
Prerequisites
Python 3.8+

Node.js and npm

A Groq API key

1. Clone the Repository
git clone https://github.com/your-username/your-repo.git
cd reqsynth


2. Backend Setup
Navigate to the backend directory:

cd backend


Create a virtual environment and install dependencies:

python -m venv venv
source venv/bin/activate  # On Windows, use `venv\Scripts\activate`
pip install -r requirements.txt


Create a .env file with your Groq API key:

GROQ_API_KEY=your_groq_api_key_here


Run the backend server:

uvicorn main:app --reload


The server will be running at http://127.0.0.1:8000.

3. Frontend Setup
In a new terminal, navigate to the frontend directory:

cd frontend


Install the dependencies:

npm install


Run the frontend development server:

npm start


The application should open in your browser at http://localhost:3000.

Usage
Open the web application in your browser.

Upload a Software Requirements Specification (SRS) PDF document.

Wait for the document to be processed (this may take a moment depending on the document size).

Enter your question in the input box and press Enter or click the send button.

The system will return a context-aware answer based on the document.

Evaluation
The system's performance was evaluated by generating 30 question-answer pairs from a sample SRS document and benchmarking the RAG pipeline against a direct LLM call.

Method

Accuracy (%)

Notes

Direct LLM

36.7

Struggles with context, token overflow

RAG (Chroma + LLaMA-3)

80.0

Precise chunking, focused retrieval

The optimal parameters for the RAG pipeline were found to be a chunk size of 1000 characters with a 200-character overlap, and a top-k value of 3 for retrieval.

Acknowledgments
This project was completed as part of a research internship at the Indian Institute of Information Technology Vadodara, under the academic guidance of Dr. Bhupendra Kumar.