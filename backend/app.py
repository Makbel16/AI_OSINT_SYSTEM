from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import uvicorn
from typing import Dict, Any
from datetime import datetime

from backend.api import news_routes, sentiment_routes, search_routes, notifications_routes
from database.db_manager import DatabaseManager
from config.settings import Config
from utils.helpers import setup_logging

# Setup logging
logger = setup_logging('api')

# Lifespan context manager for startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting up AI-OSINT API...")
    
    # Initialize database connection
    app.state.db = DatabaseManager()
    
    # Test database connection
    try:
        with app.state.db.session_scope() as session:
            session.execute("SELECT 1")
        logger.info("Database connection successful")
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
    
    logger.info("API is ready")
    yield
    
    # Shutdown
    logger.info("Shutting down API...")

# Create FastAPI app
app = FastAPI(
    title="AI-OSINT API",
    description="API for AI-Enabled Open Source Intelligence System",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS - FIXED VERSION with specific origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite default
        "http://127.0.0.1:5173",   # Vite default IP
        "http://localhost:3000",   # React default
        "http://127.0.0.1:3000",   # React default IP
        "http://localhost:8000",   # Backend itself
        "http://127.0.0.1:8000",   # Backend IP
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Include routers
app.include_router(news_routes.router, prefix="/api/news", tags=["News"])
app.include_router(sentiment_routes.router, prefix="/api/sentiment", tags=["Sentiment"])
app.include_router(search_routes.router, prefix="/api/search", tags=["Search"])
app.include_router(notifications_routes.router, prefix="/api/notifications", tags=["Notifications"])

# Root endpoint
@app.get("/")
async def root():
    return {
        "message": "Welcome to AI-OSINT API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "endpoints": {
            "news": "/api/news",
            "sentiment": "/api/sentiment",
            "search": "/api/search",
            "notifications": "/api/notifications"
        }
    }

# Health check endpoint
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "database": "connected" if hasattr(app.state, 'db') else "disconnected",
        "timestamp": datetime.now().isoformat()
    }

# Global exception handler for HTTP exceptions
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "status_code": exc.status_code
        }
    )

# Global exception handler for all other exceptions
@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc) if Config.DEBUG else "An unexpected error occurred"
        }
    )

if __name__ == "__main__":
    uvicorn.run(
        "backend.app:app",
        host=Config.HOST,
        port=Config.PORT,
        reload=Config.DEBUG
    )