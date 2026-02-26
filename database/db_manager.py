from sqlalchemy import create_engine, desc, and_, func, text
from sqlalchemy.orm import sessionmaker, scoped_session, joinedload
from sqlalchemy.exc import SQLAlchemyError
from contextlib import contextmanager
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any, Union
import hashlib
import json
import logging

from .models import Base, NewsArticle, SentimentAnalysis, ArticleEmbedding, SentimentClass
from config.settings import Config

class DatabaseManager:
    def __init__(self, db_url: str = None):
        self.db_url = db_url or Config.DATABASE_URL
        self.logger = logging.getLogger(__name__)
        
        self.engine = create_engine(
            self.db_url,
            connect_args={"check_same_thread": False} if 'sqlite' in self.db_url else {},
            echo=Config.DEBUG
        )
        self.SessionLocal = scoped_session(sessionmaker(bind=self.engine))
        
        # Create tables
        Base.metadata.create_all(self.engine)
        self.logger.info(f"Database initialized at {self.db_url}")
    
    @contextmanager
    def session_scope(self):
        """Provide a transactional scope around a series of operations."""
        session = self.SessionLocal()
        try:
            yield session
            session.commit()
        except SQLAlchemyError as e:
            session.rollback()
            self.logger.error(f"Database error: {e}")
            raise e
        finally:
            session.close()
    
    def generate_article_id(self, url: str) -> str:
        """Generate unique ID from URL"""
        return hashlib.md5(url.encode()).hexdigest()
    
    def save_article(self, article_data: Dict[str, Any]) -> Optional[NewsArticle]:
        """Save or update an article"""
        article_id = self.generate_article_id(article_data['url'])
        
        with self.session_scope() as session:
            # Check if article exists
            existing = session.query(NewsArticle).filter_by(id=article_id).first()
            if existing:
                self.logger.debug(f"Article already exists: {article_id}")
                return existing
            
            # Create new article
            article = NewsArticle(
                id=article_id,
                title=article_data.get('title', ''),
                content=article_data.get('content', ''),
                summary=article_data.get('summary', '') or article_data.get('content', '')[:200],
                url=article_data['url'],
                source=article_data.get('source', 'unknown'),
                author=article_data.get('author', ''),
                published_at=article_data.get('published_at', datetime.utcnow()),
                category=article_data.get('category', 'general'),
                language=article_data.get('language', 'en'),
                image_url=article_data.get('image_url', '')
            )
            
            session.add(article)
            self.logger.info(f"Saved article: {article.title[:50]}...")
            return article
    
    def save_articles_batch(self, articles: List[Dict[str, Any]]) -> List[NewsArticle]:
        """Save multiple articles in batch"""
        saved_articles = []
        with self.session_scope() as session:
            for article_data in articles:
                article_id = self.generate_article_id(article_data['url'])
                
                # Check if exists
                existing = session.query(NewsArticle).filter_by(id=article_id).first()
                if not existing:
                    article = NewsArticle(
                        id=article_id,
                        title=article_data.get('title', ''),
                        content=article_data.get('content', ''),
                        summary=article_data.get('summary', '') or article_data.get('content', '')[:200],
                        url=article_data['url'],
                        source=article_data.get('source', 'unknown'),
                        author=article_data.get('author', ''),
                        published_at=article_data.get('published_at', datetime.utcnow()),
                        category=article_data.get('category', 'general'),
                        language=article_data.get('language', 'en'),
                        image_url=article_data.get('image_url', '')
                    )
                    session.add(article)
                    saved_articles.append(article)
            
            self.logger.info(f"Saved {len(saved_articles)} new articles")
            return saved_articles
    
    def save_sentiment(self, article_id: str, sentiment_data: Dict[str, Any]) -> Optional[SentimentAnalysis]:
        """Save sentiment analysis results"""
        with self.session_scope() as session:
            # Check if sentiment already exists
            existing = session.query(SentimentAnalysis).filter_by(article_id=article_id).first()
            if existing:
                # Update existing
                existing.polarity = sentiment_data['polarity']
                existing.subjectivity = sentiment_data.get('subjectivity', 0.5)
                existing.sentiment_class = SentimentClass(sentiment_data['class'])
                existing.confidence = sentiment_data.get('confidence', 0.8)
                existing.analyzed_at = datetime.utcnow()
                self.logger.debug(f"Updated sentiment for article {article_id}")
                return existing
            
            # Create new
            sentiment = SentimentAnalysis(
                article_id=article_id,
                polarity=sentiment_data['polarity'],
                subjectivity=sentiment_data.get('subjectivity', 0.5),
                sentiment_class=SentimentClass(sentiment_data['class']),
                confidence=sentiment_data.get('confidence', 0.8)
            )
            session.add(sentiment)
            self.logger.debug(f"Saved sentiment for article {article_id}")
            return sentiment
    
    def save_embedding(self, article_id: str, embedding: List[float], model_name: str, 
                      chunk_index: int = 0, chunk_text: str = "") -> Optional[ArticleEmbedding]:
        """Save article embedding"""
        with self.session_scope() as session:
            embedding_json = json.dumps(embedding)
            
            embedding_obj = ArticleEmbedding(
                article_id=article_id,
                embedding=embedding_json,
                model_name=model_name,
                chunk_index=chunk_index,
                chunk_text=chunk_text
            )
            session.add(embedding_obj)
            self.logger.debug(f"Saved embedding for article {article_id} chunk {chunk_index}")
            return embedding_obj
    
    def get_article(self, article_id: str) -> Optional[Dict]:
        """Get article by ID with sentiment"""
        with self.session_scope() as session:
            article = session.query(NewsArticle).filter_by(id=article_id).first()
            if not article:
                return None
            
            result = {
                'id': article.id,
                'title': article.title,
                'content': article.content,
                'summary': article.summary,
                'url': article.url,
                'source': article.source,
                'author': article.author,
                'published_at': article.published_at.isoformat() if article.published_at else None,
                'collected_at': article.collected_at.isoformat() if article.collected_at else None,
                'category': article.category,
                'language': article.language,
                'image_url': article.image_url
            }
            
            if article.sentiment:
                result['sentiment'] = {
                    'polarity': article.sentiment.polarity,
                    'subjectivity': article.sentiment.subjectivity,
                    'class': article.sentiment.sentiment_class.value if article.sentiment.sentiment_class else None,
                    'confidence': article.sentiment.confidence,
                    'analyzed_at': article.sentiment.analyzed_at.isoformat() if article.sentiment.analyzed_at else None
                }
            
            return result
    
    def get_articles(self, 
                    limit: int = 50,
                    offset: int = 0,
                    source: Optional[str] = None,
                    start_date: Optional[datetime] = None,
                    end_date: Optional[datetime] = None,
                    category: Optional[str] = None,
                    sentiment_class: Optional[str] = None,
                    search_query: Optional[str] = None) -> List[Dict]:
        """Get articles with filters"""
        with self.session_scope() as session:
            query = session.query(NewsArticle).options(joinedload(NewsArticle.sentiment))
            
            # Apply filters
            if source:
                query = query.filter(NewsArticle.source == source)
            if start_date:
                query = query.filter(NewsArticle.published_at >= start_date)
            if end_date:
                query = query.filter(NewsArticle.published_at <= end_date)
            if category:
                query = query.filter(NewsArticle.category == category)
            if sentiment_class:
                query = query.join(SentimentAnalysis).filter(
                    SentimentAnalysis.sentiment_class == SentimentClass(sentiment_class)
                )
            if search_query:
                search_term = f"%{search_query}%"
                query = query.filter(
                    (NewsArticle.title.ilike(search_term)) |
                    (NewsArticle.content.ilike(search_term)) |
                    (NewsArticle.summary.ilike(search_term))
                )
            
            # Order and limit with offset
            articles = query.order_by(desc(NewsArticle.published_at)).offset(offset).limit(limit).all()
            
            results = []
            for article in articles:
                article_dict = {
                    'id': article.id,
                    'title': article.title,
                    'content': article.content,
                    'summary': article.summary,
                    'url': article.url,
                    'source': article.source,
                    'author': article.author,
                    'published_at': article.published_at.isoformat() if article.published_at else None,
                    'category': article.category,
                    'language': article.language,
                    'image_url': article.image_url
                }
                if article.sentiment:
                    article_dict['sentiment'] = {
                        'polarity': article.sentiment.polarity,
                        'subjectivity': article.sentiment.subjectivity,
                        'class': article.sentiment.sentiment_class.value if article.sentiment.sentiment_class else None,
                        'confidence': article.sentiment.confidence
                    }
                results.append(article_dict)
            
            return results
    
    def get_article_with_sentiment(self, article_id: str) -> Optional[Dict]:
        """Get article with its sentiment analysis (alias for get_article)"""
        return self.get_article(article_id)
    
    def get_sentiment_stats(self, days: int = 7) -> Dict:
        """Get sentiment statistics for last N days"""
        with self.session_scope() as session:
            since = datetime.utcnow() - timedelta(days=days)
            
            results = session.query(
                SentimentAnalysis.sentiment_class,
                SentimentAnalysis.polarity,
                SentimentAnalysis.confidence
            ).join(NewsArticle).filter(
                NewsArticle.published_at >= since
            ).all()
            
            if not results:
                return {
                    'total': 0,
                    'positive': 0,
                    'neutral': 0,
                    'negative': 0,
                    'avg_polarity': 0,
                    'avg_confidence': 0
                }
            
            stats = {
                'total': len(results),
                'positive': sum(1 for r in results if r.sentiment_class == SentimentClass.POSITIVE),
                'neutral': sum(1 for r in results if r.sentiment_class == SentimentClass.NEUTRAL),
                'negative': sum(1 for r in results if r.sentiment_class == SentimentClass.NEGATIVE),
                'avg_polarity': sum(r.polarity for r in results) / len(results),
                'avg_confidence': sum(r.confidence for r in results) / len(results)
            }
            
            return stats
    
    def get_sources_stats(self) -> List[Dict]:
        """Get statistics by source"""
        with self.session_scope() as session:
            results = session.query(
                NewsArticle.source,
                func.count(NewsArticle.id).label('count'),
                func.avg(SentimentAnalysis.polarity).label('avg_polarity')
            ).outerjoin(
                SentimentAnalysis, NewsArticle.id == SentimentAnalysis.article_id
            ).group_by(
                NewsArticle.source
            ).all()
            
            return [
                {
                    'source': r.source,
                    'count': r.count,
                    'avg_polarity': float(r.avg_polarity) if r.avg_polarity else 0
                }
                for r in results
            ]
    
    def search_articles(self, query: str, limit: int = 20) -> List[Dict]:
        """Basic text search in titles and content"""
        with self.session_scope() as session:
            search_term = f"%{query}%"
            articles = session.query(NewsArticle).filter(
                (NewsArticle.title.ilike(search_term)) |
                (NewsArticle.content.ilike(search_term)) |
                (NewsArticle.summary.ilike(search_term))
            ).order_by(desc(NewsArticle.published_at)).limit(limit).all()
            
            results = []
            for article in articles:
                results.append({
                    'id': article.id,
                    'title': article.title,
                    'summary': article.summary,
                    'url': article.url,
                    'source': article.source,
                    'published_at': article.published_at.isoformat() if article.published_at else None,
                    'category': article.category,
                    'image_url': article.image_url
                })
            
            return results
    
    def get_database_stats(self) -> Dict:
        """Get overall database statistics"""
        with self.session_scope() as session:
            total_articles = session.query(NewsArticle).count()
            total_with_sentiment = session.query(SentimentAnalysis).count()
            
            # Get latest article
            latest = session.query(NewsArticle).order_by(desc(NewsArticle.published_at)).first()
            
            # Get unique sources
            sources = session.query(NewsArticle.source).distinct().count()
            
            # Get category distribution
            categories = session.query(
                NewsArticle.category, 
                func.count(NewsArticle.id).label('count')
            ).group_by(NewsArticle.category).all()
            
            # Get sentiment distribution
            sentiment_dist = session.query(
                SentimentAnalysis.sentiment_class,
                func.count(SentimentAnalysis.id).label('count')
            ).group_by(SentimentAnalysis.sentiment_class).all()
            
            return {
                'total_articles': total_articles,
                'total_with_sentiment': total_with_sentiment,
                'total_sources': sources,
                'latest_article': {
                    'id': latest.id,
                    'title': latest.title,
                    'published_at': latest.published_at.isoformat() if latest.published_at else None
                } if latest else None,
                'category_distribution': {cat: count for cat, count in categories},
                'sentiment_distribution': {
                    str(s_class.value): count for s_class, count in sentiment_dist
                },
                'database_url': self.db_url
            }
    
    def delete_old_articles(self, days: int = 30):
        """Delete articles older than specified days"""
        with self.session_scope() as session:
            cutoff = datetime.utcnow() - timedelta(days=days)
            deleted = session.query(NewsArticle).filter(
                NewsArticle.published_at < cutoff
            ).delete()
            self.logger.info(f"Deleted {deleted} old articles")
            return deleted
    
    def count_articles(self) -> int:
        """Get total number of articles"""
        with self.session_scope() as session:
            return session.query(NewsArticle).count()
    
    def get_last_update(self) -> Optional[datetime]:
        """Get timestamp of last article update"""
        with self.session_scope() as session:
            latest = session.query(NewsArticle).order_by(desc(NewsArticle.collected_at)).first()
            return latest.collected_at if latest else None