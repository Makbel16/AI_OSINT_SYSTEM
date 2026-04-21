from fastapi import APIRouter, Query, Request
from typing import List, Dict, Any
from datetime import datetime

from sqlalchemy import desc

from database.db_manager import DatabaseManager
from utils.helpers import setup_logging
from database.models import NewsArticle, SentimentAnalysis

router = APIRouter()
logger = setup_logging('api.notifications')


def get_db(request: Request) -> DatabaseManager:
    """Dependency to get database instance from app state."""
    return request.app.state.db


@router.get("/recent")
async def get_recent_notifications(
    request: Request,
    limit: int = Query(10, ge=1, le=50),
) -> Dict[str, List[Dict[str, Any]]]:
    """
    Return a list of recent system notifications derived from news and sentiment activity.

    This is a simple, read-only view over recent articles and analyses so
    the UI can show meaningful notifications without a separate table.
    """
    db = get_db(request)

    events: List[Dict[str, Any]] = []

    with db.session_scope() as session:
        # Recent collected/created articles
        recent_articles = (
            session.query(NewsArticle)
            .order_by(desc(NewsArticle.collected_at))
            .limit(limit)
            .all()
        )

        for article in recent_articles:
            created_at = article.collected_at or article.published_at or datetime.utcnow()
            events.append(
                {
                    "id": f"article:{article.id}",
                    "type": "article_collected",
                    "title": article.title[:80] if article.title else "New article collected",
                    "message": f'New article from {article.source or "unknown source"}',
                    "created_at": created_at.isoformat(),
                }
            )

        # Recent sentiment analyses
        recent_sentiments = (
            session.query(SentimentAnalysis)
            .order_by(desc(SentimentAnalysis.analyzed_at))
            .limit(limit)
            .all()
        )

        for s in recent_sentiments:
            created_at = s.analyzed_at or datetime.utcnow()
            events.append(
                {
                    "id": f"sentiment:{s.id}",
                    "type": "sentiment_analyzed",
                    "title": "Sentiment analysis completed",
                    "message": f"Sentiment for article {s.article_id} classified as {s.sentiment_class.value if s.sentiment_class else 'unknown'}",
                    "created_at": created_at.isoformat(),
                }
            )

    # Sort combined events by created_at (descending) and trim to limit
    events.sort(key=lambda e: e["created_at"], reverse=True)
    events = events[:limit]

    return {"notifications": events}

