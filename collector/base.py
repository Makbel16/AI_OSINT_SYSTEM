from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime
from utils.helpers import setup_logging, validate_url

class BaseCollector(ABC):
    """Abstract base class for all collectors"""
    
    def __init__(self, name: str):
        self.name = name
        self.logger = setup_logging(f'collector.{name}')
    
    @abstractmethod
    def fetch_articles(self, topic: str, limit: int = 50, **kwargs) -> List[Dict[str, Any]]:
        """Fetch articles from source"""
        pass
    
    def normalize_article(self, raw_article: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize article to standard format"""
        # Get content from various possible fields
        content = (
            raw_article.get('content') or 
            raw_article.get('description') or 
            raw_article.get('summary') or 
            ''
        )
        
        # Get summary
        summary = (
            raw_article.get('summary') or 
            raw_article.get('description') or 
            content[:200] if content else ''
        )
        
        # Parse date
        published_at = raw_article.get('published_at') or raw_article.get('publishedAt')
        if isinstance(published_at, str):
            try:
                published_at = datetime.fromisoformat(published_at.replace('Z', '+00:00'))
            except:
                published_at = datetime.now()
        
        return {
            'title': raw_article.get('title', '').strip(),
            'content': content.strip(),
            'summary': summary.strip(),
            'url': raw_article.get('url', ''),
            'source': raw_article.get('source', self.name),
            'author': raw_article.get('author', ''),
            'published_at': published_at or datetime.now(),
            'category': raw_article.get('category', 'general'),
            'language': raw_article.get('language', 'en'),
            'image_url': raw_article.get('urlToImage') or raw_article.get('image_url', '')
        }
    
    def validate_article(self, article: Dict[str, Any]) -> bool:
        """Validate article has required fields"""
        required_fields = ['title', 'url']
        
        # Check required fields
        for field in required_fields:
            if not article.get(field):
                self.logger.debug(f"Missing required field: {field}")
                return False
        
        # Validate URL
        if not validate_url(article['url']):
            self.logger.debug(f"Invalid URL: {article['url']}")
            return False
        
        # Title should not be empty or too short
        if len(article['title'].strip()) < 5:
            self.logger.debug(f"Title too short: {article['title']}")
            return False
        
        return True
    
    def filter_duplicates(self, articles: List[Dict]) -> List[Dict]:
        """Remove duplicate articles based on URL"""
        seen_urls = set()
        unique_articles = []
        
        for article in articles:
            url = article.get('url')
            if url and url not in seen_urls:
                seen_urls.add(url)
                unique_articles.append(article)
        
        self.logger.debug(f"Filtered {len(articles) - len(unique_articles)} duplicates")
        return unique_articles