import requests
from bs4 import BeautifulSoup
from newspaper import Article
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse
import time
from .base import BaseCollector
from config.settings import Config
from utils.helpers import validate_url, retry

class WebScraper(BaseCollector):
    """Web scraper for direct article extraction"""
    
    def __init__(self):
        super().__init__('scraper')
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': Config.USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        })
    
    @retry(max_attempts=3, delay=2)
    def _fetch_url(self, url: str) -> Optional[str]:
        """Fetch URL content with retry logic"""
        response = self.session.get(url, timeout=Config.REQUEST_TIMEOUT)
        response.raise_for_status()
        return response.text
    
    def fetch_articles(self, 
                      urls: List[str],
                      use_newspaper: bool = True,
                      **kwargs) -> List[Dict[str, Any]]:
        """Fetch articles from direct URLs"""
        
        articles = []
        
        for url in urls:
            if not validate_url(url):
                self.logger.warning(f"Invalid URL: {url}")
                continue
            
            try:
                self.logger.info(f"Scraping: {url}")
                
                if use_newspaper:
                    article_data = self._extract_with_newspaper(url)
                else:
                    article_data = self._extract_with_bs4(url)
                
                if article_data and self.validate_article(article_data):
                    articles.append(article_data)
                    self.logger.info(f"Successfully scraped: {article_data['title'][:50]}...")
                else:
                    self.logger.warning(f"Failed to extract article from {url}")
                
                # Be polite
                time.sleep(1)
                
            except Exception as e:
                self.logger.error(f"Failed to scrape {url}: {e}")
        
        return articles
    
    def _extract_with_newspaper(self, url: str) -> Dict[str, Any]:
        """Extract article using newspaper3k"""
        try:
            article = Article(url)
            article.download()
            article.parse()
            
            # Optional NLP
            try:
                article.nlp()
                summary = article.summary
                keywords = article.keywords
            except:
                summary = article.text[:200]
                keywords = []
            
            # Get publish date
            publish_date = article.publish_date or datetime.now()
            
            return self.normalize_article({
                'title': article.title,
                'content': article.text,
                'summary': summary,
                'url': url,
                'source': urlparse(url).netloc,
                'author': ', '.join(article.authors) if article.authors else '',
                'published_at': publish_date,
                'image_url': article.top_image,
                'keywords': keywords
            })
            
        except Exception as e:
            self.logger.error(f"Newspaper extraction failed: {e}")
            return {}
    
    def _extract_with_bs4(self, url: str) -> Dict[str, Any]:
        """Extract article using BeautifulSoup (fallback method)"""
        try:
            html = self._fetch_url(url)
            soup = BeautifulSoup(html, 'lxml')
            
            # Remove script and style elements
            for script in soup(["script", "style", "nav", "header", "footer", "aside"]):
                script.decompose()
            
            # Try to find article content
            article_tag = soup.find('article') or soup.find('main') or soup.find('div', class_=re.compile(r'(article|content|post)'))
            
            if article_tag:
                text = article_tag.get_text()
            else:
                # Fallback to body text
                text = soup.get_text()
            
            # Clean text
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text = ' '.join(chunk for chunk in chunks if chunk)
            
            # Extract title
            title = soup.find('h1')
            title_text = title.get_text() if title else urlparse(url).netloc
            
            # Extract meta description
            meta_desc = soup.find('meta', attrs={'name': 'description'})
            summary = meta_desc.get('content', '') if meta_desc else text[:200]
            
            # Extract author
            author_tag = soup.find('meta', attrs={'name': 'author'})
            author = author_tag.get('content', '') if author_tag else ''
            
            # Extract publish date
            date_tag = soup.find('meta', attrs={'property': 'article:published_time'}) or \
                      soup.find('meta', attrs={'name': 'publication_date'})
            publish_date = date_tag.get('content', '') if date_tag else ''
            
            return self.normalize_article({
                'title': title_text,
                'content': text,
                'summary': summary,
                'url': url,
                'source': urlparse(url).netloc,
                'author': author,
                'published_at': publish_date,
                'image_url': self._extract_image_bs4(soup)
            })
            
        except Exception as e:
            self.logger.error(f"BS4 extraction failed: {e}")
            return {}
    
    def _extract_image_bs4(self, soup) -> str:
        """Extract main image using BeautifulSoup"""
        # Try og:image
        og_image = soup.find('meta', property='og:image')
        if og_image and og_image.get('content'):
            return og_image['content']
        
        # Try first large image in article
        article = soup.find('article') or soup.find('main') or soup
        img = article.find('img')
        if img and img.get('src'):
            src = img['src']
            if src.startswith('//'):
                src = 'https:' + src
            return src
        
        return ''
    
    def search_and_scrape(self, 
                         query: str, 
                         search_engine: str = 'google',
                         num_results: int = 5) -> List[Dict[str, Any]]:
        """Search for articles and scrape them"""
        
        # This would integrate with search APIs
        # For now, return empty list as placeholder
        self.logger.warning("Search and scrape requires search API integration")
        return []
    
    def batch_scrape(self, urls: List[str], max_workers: int = 3) -> List[Dict]:
        """Scrape multiple URLs in parallel"""
        from concurrent.futures import ThreadPoolExecutor, as_completed
        
        articles = []
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            future_to_url = {executor.submit(self._extract_with_newspaper, url): url 
                           for url in urls}
            
            for future in as_completed(future_to_url):
                url = future_to_url[future]
                try:
                    article = future.result(timeout=30)
                    if article and self.validate_article(article):
                        articles.append(article)
                        self.logger.info(f"Scraped: {url}")
                except Exception as e:
                    self.logger.error(f"Failed to scrape {url}: {e}")
        
        return articles