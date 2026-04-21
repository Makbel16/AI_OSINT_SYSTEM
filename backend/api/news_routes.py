from fastapi import APIRouter, Depends, HTTPException, Query, Request
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent.parent))

from database.db_manager import DatabaseManager
from collector.orchestrator import CollectorOrchestrator
from backend.schemas.response_models import (
    ArticleResponse,
    ArticleListResponse,
    CollectionResponse,
    ErrorResponse,
)
from utils.helpers import setup_logging
from textblob import TextBlob

router = APIRouter()
logger = setup_logging('api.news')

def get_db(request: Request) -> DatabaseManager:
    """Dependency to get database instance"""
    return request.app.state.db

@router.get("/", response_model=ArticleListResponse)
async def get_articles(
    request: Request,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    source: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sentiment: Optional[str] = Query(None, pattern="^(positive|neutral|negative)$"),
    search: Optional[str] = Query(None)
):
    """Get articles with optional filters"""
    db = get_db(request)
    
    # Parse dates if provided
    start = None
    end = None
    
    if start_date:
        try:
            start = datetime.fromisoformat(start_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format")
    
    if end_date:
        try:
            end = datetime.fromisoformat(end_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format")
    
    # Get articles
    articles = db.get_articles(
        limit=limit,
        offset=offset,
        source=source,
        category=category,
        start_date=start,
        end_date=end,
        sentiment_class=sentiment,
        search_query=search
    )
    
    # Get total count (simplified - in production use count query)
    total = len(articles) if len(articles) < limit else limit + offset + 100
    
    return ArticleListResponse(
        total=total,
        limit=limit,
        offset=offset,
        articles=articles
    )

@router.get("/{article_id}", response_model=ArticleResponse)
async def get_article(
    article_id: str,
    request: Request
):
    """Get a specific article by ID"""
    db = get_db(request)
    article = db.get_article(article_id)
    
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    return article

@router.post("/collect", response_model=CollectionResponse)
async def collect_news(
    request: Request,
    topic: str = Query(..., description="Topic to search for"),
    days_back: int = Query(1, ge=1, le=7),
    limit: int = Query(50, ge=1, le=200)
):
    """Trigger news collection for a topic"""
    db = get_db(request)
    
    # Normalize topic
    original_topic = topic or ""
    normalized_topic = " ".join(original_topic.strip().split())
    corrected_topic: Optional[str] = None

    # Try to correct obvious spelling mistakes using TextBlob
    try:
        if normalized_topic:
            blob = TextBlob(normalized_topic)
            suggested = str(blob.correct())
            if suggested and suggested.lower() != normalized_topic.lower():
                corrected_topic = suggested
    except Exception as e:
        logger.warning(f"Topic autocorrect failed for '{normalized_topic}': {e}")

    # Log the received parameters
    logger.info(
        f"Collection request received - Topic: '{original_topic}', "
        f"Normalized: '{normalized_topic}', Corrected: '{corrected_topic}', "
        f"Days back: {days_back}, Limit: {limit}"
    )
    
    try:
        # Initialize collector
        collector = CollectorOrchestrator()

        all_articles = []

        # Always collect with the normalized topic
        logger.info(f"Starting collection for topic: '{normalized_topic}'")
        all_articles.extend(
            collector.collect_all(
                topic=normalized_topic,
                days_back=days_back,
                limit_per_source=limit // 2,  # Distribute limit across sources
            )
        )

        # If we have a different corrected topic, also collect for that
        if corrected_topic and corrected_topic.lower() != normalized_topic.lower():
            logger.info(f"Starting additional collection for corrected topic: '{corrected_topic}'")
            all_articles.extend(
                collector.collect_all(
                    topic=corrected_topic,
                    days_back=days_back,
                    limit_per_source=limit // 2,
                )
            )
        
        logger.info(
            f"Collector returned {len(all_articles)} raw articles for topics: "
            f"'{normalized_topic}' and '{corrected_topic or normalized_topic}'"
        )
        
        # Save to database
        saved_count = 0
        skipped_count = 0
        for article in all_articles:
            # Check if article already exists before saving
            article_id = db.generate_article_id(article['url'])
            with db.session_scope() as session:
                from database.models import NewsArticle
                existing = session.query(NewsArticle).filter_by(id=article_id).first()
                if existing:
                    skipped_count += 1
                    continue
            
            db_article = db.save_article(article)
            if db_article:
                saved_count += 1
        
        logger.info(
            f"Collection complete - Topic: '{original_topic}', "
            f"Normalized: '{normalized_topic}', Corrected: '{corrected_topic}', "
            f"Collected: {len(all_articles)}, Saved: {saved_count}, "
            f"Skipped (duplicates): {skipped_count}"
        )
        
        return CollectionResponse(
            topic=original_topic,
            normalized_topic=normalized_topic or None,
            corrected_topic=corrected_topic,
            articles_collected=len(all_articles),
            articles_saved=saved_count,
            days_back=days_back,
        )
        
    except Exception as e:
        logger.error(f"Collection failed for topic '{topic}': {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Collection failed: {str(e)}")

@router.get("/sources/list")
async def get_sources(request: Request):
    """Get list of available news sources"""
    db = get_db(request)
    sources = db.get_sources_stats()
    return {"sources": sources}

@router.get("/stats/overview")
async def get_news_stats(
    request: Request,
    days: int = Query(7, ge=1, le=30)
):
    """Get news statistics"""
    db = get_db(request)
    
    stats = {
        "total_articles": db.get_database_stats()['total_articles'],
        "sentiment_distribution": db.get_sentiment_stats(days),
        "sources": db.get_sources_stats()[:10]  # Top 10 sources
    }
    
    return stats

@router.delete("/{article_id}")
async def delete_article(
    article_id: str,
    request: Request
):
    """Delete an article (admin only)"""
    # In production, add authentication
    db = get_db(request)
    
    # Implement delete method in db_manager
    # For now return not implemented
    raise HTTPException(status_code=501, detail="Delete not implemented yet")