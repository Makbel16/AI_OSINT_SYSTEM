from pydantic import BaseModel, Field, HttpUrl
from typing import List, Optional, Dict, Any
from datetime import datetime

# Article schemas
class ArticleBase(BaseModel):
    id: str
    title: str
    url: str
    source: str
    published_at: Optional[datetime] = None
    category: Optional[str] = None

class ArticleResponse(ArticleBase):
    content: Optional[str] = None
    summary: Optional[str] = None
    author: Optional[str] = None
    image_url: Optional[str] = None
    language: Optional[str] = 'en'
    sentiment: Optional[Dict[str, Any]] = None
    
    class Config:
        from_attributes = True

class ArticleListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    articles: List[ArticleResponse]

# Sentiment schemas
class SentimentResponse(BaseModel):
    text: str
    sentiment: str = Field(..., pattern="^(positive|neutral|negative)$")
    polarity: float = Field(..., ge=-1.0, le=1.0)
    subjectivity: float = Field(..., ge=0.0, le=1.0)
    confidence: float = Field(..., ge=0.0, le=1.0)
    model_used: str
    details: Optional[Dict[str, Any]] = None

class SentimentBatchResponse(BaseModel):
    total: int
    results: List[Dict[str, Any]]
    summary: Dict[str, Any]

class SentimentStatsResponse(BaseModel):
    period_days: int
    total_articles: int
    distribution: Dict[str, int]
    average_polarity: float
    average_confidence: float

# Search schemas
class SearchResult(BaseModel):
    id: Optional[str] = None
    title: str
    url: Optional[str] = None
    source: Optional[str] = None
    published_at: Optional[str] = None
    category: Optional[str] = None
    summary: Optional[str] = None
    similarity: float = Field(..., ge=0.0, le=1.0)
    distance: Optional[float] = None

class SearchResponse(BaseModel):
    query: str
    total_results: int
    results: List[SearchResult]
    filters_applied: Optional[Dict[str, Any]] = None
    search_time: Optional[str] = None

class HybridSearchResponse(BaseModel):
    query: str
    total_results: int
    results: List[Dict[str, Any]]
    weights: Dict[str, float]

class SimilarArticlesResponse(BaseModel):
    article_id: str
    article_title: str
    total_similar: int
    results: List[SearchResult]

# Collection schemas
class CollectionResponse(BaseModel):
    topic: str
    normalized_topic: Optional[str] = None
    corrected_topic: Optional[str] = None
    articles_collected: int
    articles_saved: int
    days_back: int
    collection_time: Optional[str] = None

# Error schema
class ErrorResponse(BaseModel):
    error: str
    status_code: int
    details: Optional[Dict[str, Any]] = None

# Health check
class HealthCheckResponse(BaseModel):
    status: str
    database: str
    timestamp: str