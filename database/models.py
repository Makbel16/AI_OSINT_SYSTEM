from sqlalchemy import create_engine, Column, String, Text, DateTime, Float, Integer, ForeignKey, Enum, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

Base = declarative_base()

class SentimentClass(enum.Enum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"

class NewsArticle(Base):
    __tablename__ = 'news_articles'
    
    id = Column(String(64), primary_key=True)
    title = Column(String(500), nullable=False)
    content = Column(Text)
    summary = Column(Text)
    url = Column(String(512), unique=True, nullable=False)
    source = Column(String(100))
    author = Column(String(200))
    published_at = Column(DateTime)
    collected_at = Column(DateTime, default=datetime.utcnow)
    category = Column(String(50))
    language = Column(String(10), default='en')
    image_url = Column(String(512))  # This line is correct
    
    # Relationships
    sentiment = relationship("SentimentAnalysis", back_populates="article", uselist=False, cascade="all, delete-orphan")
    embeddings = relationship("ArticleEmbedding", back_populates="article", cascade="all, delete-orphan")
    
    # Indexes
    __table_args__ = (
        Index('idx_article_published', published_at),
        Index('idx_article_source', source),
        Index('idx_article_category', category),
    )
    
    def __repr__(self):
        return f"<NewsArticle(id='{self.id}', title='{self.title[:50]}...')>"
    
    def to_dict(self):
        """Convert to dictionary"""
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'summary': self.summary,
            'url': self.url,
            'source': self.source,
            'author': self.author,
            'published_at': self.published_at.isoformat() if self.published_at else None,
            'collected_at': self.collected_at.isoformat() if self.collected_at else None,
            'category': self.category,
            'language': self.language,
            'image_url': self.image_url
        }

class SentimentAnalysis(Base):
    __tablename__ = 'sentiment_analysis'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    article_id = Column(String(64), ForeignKey('news_articles.id', ondelete='CASCADE'), unique=True)
    polarity = Column(Float)
    subjectivity = Column(Float)
    sentiment_class = Column(Enum(SentimentClass))
    confidence = Column(Float)
    analyzed_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    article = relationship("NewsArticle", back_populates="sentiment")
    
    # Indexes
    __table_args__ = (
        Index('idx_sentiment_class', sentiment_class),
        Index('idx_sentiment_analyzed', analyzed_at),
    )
    
    def __repr__(self):
        return f"<SentimentAnalysis(article_id='{self.article_id}', class='{self.sentiment_class}')>"
    
    def to_dict(self):
        return {
            'article_id': self.article_id,
            'polarity': self.polarity,
            'subjectivity': self.subjectivity,
            'class': self.sentiment_class.value if self.sentiment_class else None,
            'confidence': self.confidence,
            'analyzed_at': self.analyzed_at.isoformat() if self.analyzed_at else None
        }

class ArticleEmbedding(Base):
    __tablename__ = 'article_embeddings'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    article_id = Column(String(64), ForeignKey('news_articles.id', ondelete='CASCADE'))
    embedding = Column(Text)  # Store as JSON string
    model_name = Column(String(50))
    chunk_index = Column(Integer, default=0)
    chunk_text = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    article = relationship("NewsArticle", back_populates="embeddings")
    
    # Indexes
    __table_args__ = (
        Index('idx_embedding_article', article_id),
        Index('idx_embedding_model', model_name),
    )
    
    def __repr__(self):
        return f"<ArticleEmbedding(article_id='{self.article_id}', model='{self.model_name}')>"