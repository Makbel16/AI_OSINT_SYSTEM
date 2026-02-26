import requests
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from .base import BaseCollector
from config.settings import Config
from utils.helpers import retry

class NewsAPICollector(BaseCollector):
    """Collector for NewsAPI.org"""
    
    def __init__(self):
        super().__init__('newsapi')
        self.api_key = Config.NEWSAPI_KEY
        self.base_url = "https://newsapi.org/v2"
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': Config.USER_AGENT,
            'X-Api-Key': self.api_key
        })
        
        if not self.api_key:
            self.logger.warning("NewsAPI key not configured. Set NEWSAPI_KEY in .env file.")
    
    @retry(max_attempts=3, delay=1)
    def _make_request(self, endpoint: str, params: dict) -> dict:
        """Make API request with retry logic"""
        response = self.session.get(
            f"{self.base_url}/{endpoint}",
            params=params,
            timeout=Config.REQUEST_TIMEOUT
        )
        response.raise_for_status()
        return response.json()
    
    def fetch_articles(self, 
                      topic: str, 
                      limit: int = 50,
                      from_date: Optional[datetime] = None,
                      to_date: Optional[datetime] = None,
                      sources: Optional[List[str]] = None,
                      language: str = 'en',
                      sort_by: str = 'publishedAt') -> List[Dict[str, Any]]:
        """Fetch articles from NewsAPI"""
        
        if not self.api_key:
            self.logger.error("NewsAPI key not configured")
            return []
        
        # Prepare parameters
        params = {
            'q': topic,
            'pageSize': min(limit, 100),  # API max is 100
            'language': language,
            'sortBy': sort_by
        }
        
        if from_date:
            params['from'] = from_date.strftime('%Y-%m-%d')
        if to_date:
            params['to'] = to_date.strftime('%Y-%m-%d')
        if sources:
            params['sources'] = ','.join(sources)
        
        try:
            self.logger.info(f"Fetching articles for topic: {topic}")
            data = self._make_request('everything', params)
            
            if data['status'] != 'ok':
                self.logger.error(f"API error: {data.get('message', 'Unknown error')}")
                return []
            
            articles = []
            for item in data.get('articles', []):
                # Extract source name
                source_name = item.get('source', {}).get('name', 'NewsAPI')
                
                normalized = self.normalize_article({
                    'title': item.get('title'),
                    'content': item.get('content') or item.get('description'),
                    'description': item.get('description'),
                    'url': item.get('url'),
                    'source': source_name,
                    'author': item.get('author'),
                    'published_at': item.get('publishedAt'),
                    'urlToImage': item.get('urlToImage'),
                    'category': topic
                })
                
                if self.validate_article(normalized):
                    articles.append(normalized)
            
            # Filter duplicates
            articles = self.filter_duplicates(articles)
            
            self.logger.info(f"Successfully fetched {len(articles)} articles")
            return articles[:limit]
            
        except requests.exceptions.RequestException as e:
            self.logger.error(f"Request failed: {e}")
            return []
        except Exception as e:
            self.logger.error(f"Unexpected error: {e}")
            return []
    
    def get_top_headlines(self, 
                         country: str = 'us',
                         category: Optional[str] = None,
                         limit: int = 50) -> List[Dict[str, Any]]:
        """Fetch top headlines"""
        
        if not self.api_key:
            self.logger.error("NewsAPI key not configured")
            return []
        
        params = {
            'country': country,
            'pageSize': min(limit, 100)
        }
        
        if category:
            params['category'] = category
        
        try:
            self.logger.info(f"Fetching top headlines for {country}/{category if category else 'all'}")
            data = self._make_request('top-headlines', params)
            
            if data['status'] != 'ok':
                self.logger.error(f"API error: {data.get('message', 'Unknown error')}")
                return []
            
            articles = []
            for item in data.get('articles', []):
                source_name = item.get('source', {}).get('name', 'NewsAPI')
                
                normalized = self.normalize_article({
                    'title': item.get('title'),
                    'content': item.get('content') or item.get('description'),
                    'description': item.get('description'),
                    'url': item.get('url'),
                    'source': source_name,
                    'author': item.get('author'),
                    'published_at': item.get('publishedAt'),
                    'urlToImage': item.get('urlToImage'),
                    'category': category or 'headlines'
                })
                
                if self.validate_article(normalized):
                    articles.append(normalized)
            
            articles = self.filter_duplicates(articles)
            self.logger.info(f"Fetched {len(articles)} headlines")
            return articles[:limit]
            
        except Exception as e:
            self.logger.error(f"Failed to fetch headlines: {e}")
            return []
    
    def get_sources(self, category: Optional[str] = None, language: str = 'en') -> List[Dict]:
        """Get available news sources"""
        params = {'language': language}
        if category:
            params['category'] = category
        
        try:
            data = self._make_request('sources', params)
            return data.get('sources', [])
        except Exception as e:
            self.logger.error(f"Failed to fetch sources: {e}")
            return []