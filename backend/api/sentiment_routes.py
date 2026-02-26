from fastapi import APIRouter, Depends, HTTPException, Query, Request
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))

from database.db_manager import DatabaseManager
from sentiment.analyzer import SentimentAnalyzer
from sentiment.utils import sentiment_utils
from backend.schemas.response_models import (
    SentimentResponse,
    SentimentBatchResponse,
    SentimentStatsResponse
)

router = APIRouter()

def get_db(request: Request) -> DatabaseManager:
    return request.app.state.db

@router.post("/analyze", response_model=SentimentResponse)
async def analyze_sentiment(
    text: str = Query(..., min_length=1, max_length=5000),
    model: str = Query("vader", regex="^(vader|textblob|ensemble)$")
):
    """Analyze sentiment of provided text"""
    
    analyzer = SentimentAnalyzer()
    
    if model == "ensemble":
        result = analyzer.analyze_with_all(text)
    else:
        if model != analyzer.model_name:
            analyzer.switch_model(model)
        result = analyzer.analyze(text)
    
    return SentimentResponse(
        text=text[:200] + "..." if len(text) > 200 else text,
        sentiment=result['class'],
        polarity=result['polarity'],
        subjectivity=result.get('subjectivity', 0.5),
        confidence=result.get('confidence', 0.8),
        model_used=result.get('analyzer', model),
        details=result
    )

@router.post("/analyze/batch", response_model=SentimentBatchResponse)
async def analyze_batch(
    texts: List[str],
    model: str = Query("vader", regex="^(vader|textblob|ensemble)$")
):
    """Analyze multiple texts in batch"""
    
    if len(texts) > 100:
        raise HTTPException(status_code=400, detail="Maximum 100 texts per batch")
    
    analyzer = SentimentAnalyzer()
    
    if model != analyzer.model_name:
        analyzer.switch_model(model)
    
    results = analyzer.analyze_batch(texts)
    
    return SentimentBatchResponse(
        total=len(results),
        results=results,
        summary={
            'positive': sum(1 for r in results if r['class'] == 'positive'),
            'neutral': sum(1 for r in results if r['class'] == 'neutral'),
            'negative': sum(1 for r in results if r['class'] == 'negative'),
            'avg_polarity': sum(r['polarity'] for r in results) / len(results) if results else 0
        }
    )

@router.get("/article/{article_id}")
async def get_article_sentiment(
    article_id: str,
    request: Request
):
    """Get sentiment analysis for a specific article"""
    db = get_db(request)
    
    article = db.get_article_with_sentiment(article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    if 'sentiment' not in article:
        # Analyze if not already analyzed
        analyzer = SentimentAnalyzer()
        text = f"{article['title']} {article.get('content', '')[:1000]}"
        sentiment = analyzer.analyze(text)
        
        # Save to database
        db.save_sentiment(article_id, sentiment)
        article['sentiment'] = sentiment
    
    return article

@router.get("/stats", response_model=SentimentStatsResponse)
async def get_sentiment_stats(
    request: Request,
    days: int = Query(7, ge=1, le=30)
):
    """Get overall sentiment statistics"""
    db = get_db(request)
    
    stats = db.get_sentiment_stats(days)
    
    return SentimentStatsResponse(
        period_days=days,
        total_articles=stats['total'],
        distribution={
            'positive': stats['positive'],
            'neutral': stats['neutral'],
            'negative': stats['negative']
        },
        average_polarity=stats['avg_polarity'],
        average_confidence=stats.get('avg_confidence', 0.8)
    )

@router.get("/trend")
async def get_sentiment_trend(
    request: Request,
    days: int = Query(7, ge=1, le=30)
):
    """Get sentiment trend over time"""
    db = get_db(request)
    
    # This would need a time-series query
    # For now, return sample data
    from random import uniform
    
    dates = [(datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d') 
             for i in range(days)]
    dates.reverse()
    
    trend = []
    for date in dates:
        trend.append({
            'date': date,
            'polarity': round(uniform(-0.3, 0.8), 3),
            'positive_count': int(uniform(10, 50)),
            'neutral_count': int(uniform(20, 40)),
            'negative_count': int(uniform(5, 25))
        })
    
    return {
        'period_days': days,
        'trend': trend
    }

@router.get("/models")
async def get_available_models():
    """Get available sentiment analysis models"""
    analyzer = SentimentAnalyzer()
    return {
        'available_models': analyzer.get_available_models(),
        'active_model': analyzer.model_name
    }

@router.post("/models/switch")
async def switch_model(
    model_name: str = Query(..., regex="^(vader|textblob)$")
):
    """Switch the active sentiment model"""
    analyzer = SentimentAnalyzer()
    success = analyzer.switch_model(model_name)
    
    if not success:
        raise HTTPException(status_code=400, detail=f"Model {model_name} not available")
    
    return {
        'message': f'Switched to model: {model_name}',
        'active_model': model_name
    }

@router.post("/analyze/advanced")
async def advanced_analysis(
    text: str = Query(..., min_length=10, max_length=10000)
):
    """Perform advanced sentiment analysis with feature extraction"""
    
    analyzer = SentimentAnalyzer()
    
    # Get basic sentiment
    sentiment = analyzer.analyze_with_all(text)
    
    # Get additional features
    features = sentiment_utils.extract_sentiment_features(text)
    emotions = sentiment_utils.detect_emotion(text)
    
    return {
        'sentiment': sentiment,
        'features': features,
        'emotions': emotions,
        'readability': sentiment_utils.get_readability_score(text)
    }