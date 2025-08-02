# main.py

from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel
from typing import List, Dict
import contextlib

# Your custom modules
from modules.load_vectorstore import load_vectorstore, PERSIST_DIR
from modules.llm import get_llm_chain
from modules.query_handlers import query_chain
from logger import logger

# --- Model & Pipeline Cache ---
# This dictionary will hold our initialized RAG pipeline components
# so they are not reloaded on every request.
rag_pipeline: Dict = {}

# --- Lifespan Manager for Startup/Shutdown ---
# This is the modern FastAPI way to handle startup/shutdown events.
@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    # --- Startup Logic ---
    logger.info("Application startup: Initializing RAG pipeline...")
    
    # Use a thread pool for the initial model loading to avoid blocking
    # the main thread, even on startup.
    def initialize_models():
        from langchain_community.vectorstores import Chroma
        from langchain_community.embeddings import HuggingFaceBgeEmbeddings

        # 1. Load the embedding model once
        embedding_function = HuggingFaceBgeEmbeddings(model_name="BAAI/bge-small-en-v1.5")
        
        # 2. Load the vector store once
        vectorstore = Chroma(
            persist_directory=PERSIST_DIR,
            embedding_function=embedding_function
        )
        
        # 3. Create the full RAG chain once
        rag_pipeline["chain"] = get_llm_chain(vectorstore)
    
    await run_in_threadpool(initialize_models)
    
    logger.info("RAG pipeline initialization complete.")
    
    yield # The application runs here
    
    # --- Shutdown Logic ---
    logger.info("Application shutdown: Clearing resources.")
    rag_pipeline.clear()


# --- FastAPI App Initialization ---
app = FastAPI(
    title="RagBot2.0",
    lifespan=lifespan # Use the lifespan manager
)

# --- CORS Middleware ---
# Allows your React frontend (running on localhost:3000) to communicate with this backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], # IMPORTANT: For production, change this to your frontend's domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Model for Request Body ---
# This defines the expected structure for the /ask/ endpoint's JSON payload.
# It provides automatic validation and documentation.
class QuestionRequest(BaseModel):
    question: str

# --- General Exception Handler Middleware ---
@app.middleware("http")
async def catch_exception_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as exc:
        logger.exception("UNHANDLED EXCEPTION")
        return JSONResponse(status_code=500, content={"error": "An internal server error occurred."})

# --- API Endpoints ---
@app.post("/upload_pdfs/")
async def upload_pdfs(files: List[UploadFile] = File(...)):
    try:
        logger.info(f"Received {len(files)} files for processing.")
        
        # Run the synchronous, CPU/IO-bound function in a thread pool
        await run_in_threadpool(load_vectorstore, files)
        
        logger.info("Documents processed and added to ChromaDB.")
        return {"message": "Files processed and vectorstore updated successfully!"}
    except Exception as e:
        logger.exception("Error during PDF upload and processing.")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ask/")
async def ask_question(request: QuestionRequest):
    """
    Receives a question in a JSON body, queries the RAG chain, and returns the response.
    """
    try:
        question = request.question
        logger.info(f"User query: {question}")

        chain = rag_pipeline.get("chain")
        if not chain:
            raise HTTPException(status_code=503, detail="RAG pipeline is not available or still initializing.")

        # Run the synchronous RAG query in a thread pool to avoid blocking the server
        result = await run_in_threadpool(query_chain, chain, question)
        
        logger.info("Query processed successfully.")
        return result  # Assumes query_chain returns a JSON-serializable dict (e.g., {"response": "..."})
    except Exception as e:
        logger.exception("Error processing question.")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/test")
async def test():
    return {"message": "FastAPI backend is running successfully!"}