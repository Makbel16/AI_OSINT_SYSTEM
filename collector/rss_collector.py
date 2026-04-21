import feedparser
from datetime import datetime
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse
import time
from .base import BaseCollector
from config.settings import Config

class RSSCollector(BaseCollector):
    """Collector for RSS feeds"""
    
    # Common RSS feeds for news sources
    DEFAULT_FEEDS = {
        'bbc': 'http://feeds.bbci.co.uk/news/rss.xml',
        'cnn': 'http://rss.cnn.com/rss/cnn_topstories.rss',
        'reuters': 'https://www.reutersagency.com/feed/?best-topics=business-finance&post_type=best',
        'techcrunch': 'https://techcrunch.com/feed/',
        'theverge': 'https://www.theverge.com/rss/index.xml',
        'wired': 'https://www.wired.com/feed/rss',
        'nytimes': 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
        'guardian': 'https://www.theguardian.com/world/rss',
        'apnews': 'https://feeds.feedburner.com/AssociatedPressNews',
        'npr': 'https://feeds.npr.org/1001/rss.xml'
    }
    
    def __init__(self, feeds: Optional[Dict[str, str]] = None):
        super().__init__('rss')
        self.feeds = feeds or self.DEFAULT_FEEDS.copy()
        self.logger.info(f"Initialized with {len(self.feeds)} RSS feeds")
    
    def fetch_articles(self, 
                      topic: Optional[str] = None,
                      limit: int = 50,
                      sources: Optional[List[str]] = None,
                      **kwargs) -> List[Dict[str, Any]]:
        """Fetch articles from RSS feeds"""
        
        def topic_matches(entry_title: str, entry_summary: str, topic_str: str) -> bool:
            """
            RSS topic matching.
            Old behavior required the *entire* topic string to appear in title/summary,
            which is too strict for multi-word topics (e.g. "global politics").
            New behavior:
            - if topic is a single word: substring match
            - if topic has multiple words: match if ANY meaningful keyword appears
              (keywords are words length >= 3)
            """
            if not topic_str:
                return True
            t = topic_str.strip().lower()
            title_lower = (entry_title or "").lower()
            summary_lower = (entry_summary or "").lower()

            if not t:
                return True

            # Single-token topic: keep strict-ish substring match
            if " " not in t:
                return (t in title_lower) or (t in summary_lower)

            # Multi-word topic: require at least 1 keyword hit (ignore very short words like "of", "in")
            keywords = [w for w in t.replace("-", " ").split() if len(w) >= 3]
            if not keywords:
                return (t in title_lower) or (t in summary_lower)

            for kw in keywords:
                if (kw in title_lower) or (kw in summary_lower):
                    return True
            return False

        # Determine which feeds to parse
        feed_sources = sources if sources else self.feeds.keys()
        all_articles = []
        
        for source_name in feed_sources:
            if source_name not in self.feeds:
                self.logger.warning(f"Unknown source: {source_name}")
                continue
            
            feed_url = self.feeds[source_name]
            self.logger.info(f"Parsing RSS feed: {source_name} ({feed_url})")
            
            try:
                # Parse feed with timeout
                feed = feedparser.parse(feed_url)
                
                if feed.get('bozo_exception'):
                    self.logger.warning(f"Feed parsing issue for {source_name}: {feed.bozo_exception}")
                
                # Process entries
                feed_articles = []
                for entry in feed.entries[:limit]:
                    # Filter by topic if specified
                    if topic:
                        if not topic_matches(entry.get('title', ''), entry.get('summary', ''), topic):
                            continue
                    
                    # Extract content
                    content = ''
                    if hasattr(entry, 'content') and entry.content:
                        content = entry.content[0].get('value', '')
                    elif hasattr(entry, 'summary'):
                        content = entry.summary
                    
                    # Get published date
                    published = entry.get('published', entry.get('updated', ''))
                    try:
                        # Try to parse common RSS date formats
                        if published:
                            # Handle different date formats
                            for fmt in [
                                '%a, %d %b %Y %H:%M:%S %Z',
                                '%a, %d %b %Y %H:%M:%S %z',
                                '%Y-%m-%dT%H:%M:%S%z',
                                '%Y-%m-%d %H:%M:%S',
                                '%d %b %Y %H:%M:%S'
                            ]:
                                try:
                                    published_at = datetime.strptime(published, fmt)
                                    break
                                except ValueError:
                                    continue
                            else:
                                published_at = datetime.now()
                        else:
                            published_at = datetime.now()
                    except:
                        published_at = datetime.now()
                    
                    # Get categories/tags
                    categories = []
                    if hasattr(entry, 'tags'):
                        categories = [tag.get('term', '') for tag in entry.tags if tag.get('term')]
                    
                    normalized = self.normalize_article({
                        'title': entry.get('title', ''),
                        'content': content,
                        'summary': entry.get('summary', '')[:200],
                        'url': entry.get('link', ''),
                        'source': source_name,
                        'author': entry.get('author', ''),
                        'published_at': published_at,
                        'category': categories[0] if categories else topic or 'general',
                        'image_url': self._extract_image(entry)
                    })
                    
                    if self.validate_article(normalized):
                        feed_articles.append(normalized)
                
                all_articles.extend(feed_articles)
                self.logger.info(f"Collected {len(feed_articles)} articles from {source_name}")
                
                # Be nice to RSS servers
                time.sleep(1)
                
            except Exception as e:
                self.logger.error(f"Failed to parse {source_name}: {e}")
        
        # Filter duplicates
        all_articles = self.filter_duplicates(all_articles)
        self.logger.info(f"Total unique articles collected: {len(all_articles)}")
        
        return all_articles[:limit]
    
    def _extract_image(self, entry) -> str:
        """Extract image URL from RSS entry"""
        # Try media:content
        if hasattr(entry, 'media_content') and entry.media_content:
            for media in entry.media_content:
                if media.get('url'):
                    return media['url']
        
        # Try media:thumbnail
        if hasattr(entry, 'media_thumbnail') and entry.media_thumbnail:
            for thumb in entry.media_thumbnail:
                if thumb.get('url'):
                    return thumb['url']
        
        # Try enclosures
        if hasattr(entry, 'enclosures') and entry.enclosures:
            for enc in entry.enclosures:
                if enc.get('type', '').startswith('image/'):
                    return enc.get('href', '')
        
        return ''
    
    def add_feed(self, name: str, url: str) -> bool:
        """Add a custom RSS feed"""
        if self.validate_feed(url):
            self.feeds[name] = url
            self.logger.info(f"Added feed: {name} -> {url}")
            return True
        else:
            self.logger.error(f"Invalid RSS feed URL: {url}")
            return False
    
    def validate_feed(self, url: str) -> bool:
        """Validate if URL is a valid RSS feed"""
        try:
            feed = feedparser.parse(url)
            return len(feed.entries) > 0
        except:
            return False
    
    def remove_feed(self, name: str):
        """Remove a feed"""
        if name in self.feeds:
            del self.feeds[name]
            self.logger.info(f"Removed feed: {name}")
    
    def list_feeds(self) -> Dict[str, str]:
        """List all configured feeds"""
        return self.feeds.copy()