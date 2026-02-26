from fastapi import APIRouter, Depends, HTTPException, Query, Request, Body
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))

from rag.search_engine import RAGSearchEngine
from database.db_manager import DatabaseManager
from backend.schemas.response_models import (
    SearchResponse,
    HybridSearchResponse,
    SimilarArticlesResponse
)

router = APIRouter()

def get_db(request: Request) -> DatabaseManager:
    return request.app.state.db

def get_search_engine(request: Request) -> RAGSearchEngine:
    """Dependency to get or create search engine"""
    if not hasattr(request.app.state, 'search_engine'):
        db = get_db(request)
        request.app.state.search_engine = RAGSearchEngine(db_manager=db)
    return request.app.state.search_engine

@router.get("/", response_model=SearchResponse)
async def semantic_search(
    request: Request,
    q: str = Query(..., description="Search query"),
    limit: int = Query(10, ge=1, le=50),
    sources: Optional[List[str]] = Query(None),
    categories: Optional[List[str]] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    min_similarity: float = Query(0.5, ge=0.0, le=1.0)
):
    """Perform semantic search using RAG"""
    
    search_engine = get_search_engine(request)
    
    # Build filters
    filters = {}
    if sources:
        filters['sources'] = sources
    if categories:
        filters['categories'] = categories
    if start_date:
        filters['start_date'] = start_date
    if end_date:
        filters['end_date'] = end_date
    if min_similarity:
        filters['min_similarity'] = min_similarity
    
    # Execute search
    results = search_engine.search(
        query=q,
        k=limit,
        filters=filters if filters else None
    )
    
    return SearchResponse(
        query=q,
        total_results=results['total_results'],
        results=results['results'],
        filters_applied=filters,
        search_time=results['search_time']
    )

@router.post("/hybrid", response_model=HybridSearchResponse)
async def hybrid_search(
    request: Request,
    q: str = Body(..., embed=True),
    limit: int = Body(10, ge=1, le=50),
    semantic_weight: float = Body(0.7, ge=0.0, le=1.0),
    keyword_weight: float = Body(0.3, ge=0.0, le=1.0)
):
    """Perform hybrid search combining semantic and keyword search"""
    
    search_engine = get_search_engine(request)
    
    # Normalize weights
    total = semantic_weight + keyword_weight
    semantic_weight = semantic_weight / total
    keyword_weight = keyword_weight / total
    
    results = search_engine.hybrid_search(
        query=q,
        keyword_weight=keyword_weight,
        semantic_weight=semantic_weight,
        k=limit
    )
    
    return HybridSearchResponse(
        query=q,
        total_results=results['total_results'],
        results=results['results'],
        weights=results['weights']
    )

@router.get("/similar/{article_id}", response_model=SimilarArticlesResponse)
async def find_similar_articles(
    article_id: str,
    request: Request,
    limit: int = Query(5, ge=1, le=20)
):
    """Find articles similar to a given article"""
    
    search_engine = get_search_engine(request)
    
    results = search_engine.get_similar_articles(
        article_id=article_id,
        k=limit
    )
    
    if 'error' in results:
        raise HTTPException(status_code=404, detail=results['error'])
    
    return SimilarArticlesResponse(
        article_id=article_id,
        article_title=results['article_title'],
        total_similar=results['total_similar'],
        results=results['results']
    )

@router.get("/by-date")
async def search_by_date(
    request: Request,
    q: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    limit: int = Query(10, ge=1, le=50)
):
    """Search within a specific date range"""
    
    try:
        start = datetime.fromisoformat(start_date)
        end = datetime.fromisoformat(end_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format")
    
    search_engine = get_search_engine(request)
    
    results = search_engine.search_by_date_range(
        query=q,
        start_date=start,
        end_date=end,
        k=limit
    )
    
    return results

@router.get("/by-category")
async def search_by_category(
    request: Request,
    q: str = Query(...),
    category: str = Query(...),
    limit: int = Query(10, ge=1, le=50)
):
    """Search within a specific category"""
    
    search_engine = get_search_engine(request)
    
    results = search_engine.search_by_category(
        query=q,
        category=category,
        k=limit
    )
    
    return results

@router.post("/with-context")
async def search_with_context(
    request: Request,
    q: str = Body(..., embed=True),
    max_context_length: int = Body(2000, ge=500, le=5000)
):
    """Search and return results with combined context for LLM"""
    
    search_engine = get_search_engine(request)
    
    results = search_engine.search_with_context(
        query=q,
        max_context_length=max_context_length
    )
    
    return results

@router.post("/generate-answer")
async def generate_answer(
    request: Request,
    q: str = Body(..., embed=True),
    use_openai: bool = Body(False),
    openai_api_key: Optional[str] = Body(None)
):
    """Generate an answer using RAG + optional LLM"""
    
    search_engine = get_search_engine(request)
    
    results = search_engine.generate_answer(
        query=q,
        use_openai=use_openai,
        openai_api_key=openai_api_key
    )
    
    return results

@router.post("/index/refresh")
async def refresh_index(
    request: Request,
    limit: int = Query(1000, ge=100, le=10000)
):
    """Refresh the search index from database"""
    
    search_engine = get_search_engine(request)
    
    try:
        search_engine.refresh_index(limit=limit)
        return {
            "message": "Index refresh started",
            "limit": limit,
            "status": "processing"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Index refresh failed: {str(e)}")

@router.get("/stats")
async def get_search_stats(request: Request):
    """Get search engine statistics"""
    
    search_engine = get_search_engine(request)
    stats = search_engine.get_stats()
    
    return stats