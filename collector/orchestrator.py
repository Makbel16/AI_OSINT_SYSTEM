from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor, as_completed
from .news_api import NewsAPICollector
from .rss_collector import RSSCollector
from .scraper import WebScraper
from utils.helpers import setup_logging

class CollectorOrchestrator:
    """Orchestrates multiple collectors for comprehensive news gathering"""
    
    def __init__(self, use_newsapi: bool = True, use_rss: bool = True, use_scraper: bool = False):
        self.logger = setup_logging('orchestrator')
        
        # Initialize collectors
        self.collectors = {}
        
        if use_newsapi:
            self.collectors['newsapi'] = NewsAPICollector()
        
        if use_rss:
            self.collectors['rss'] = RSSCollector()
        
        if use_scraper:
            self.collectors['scraper'] = WebScraper()
        
        # Track active collectors
        self.active_collectors = list(self.collectors.keys())
        
        self.logger.info(f"Initialized with collectors: {', '.join(self.active_collectors)}")
    
    def collect_all(self, 
                   topic: str,
                   days_back: int = 1,
                   limit_per_source: int = 50,
                   parallel: bool = True,
                   include_headlines: bool = False) -> List[Dict[str, Any]]:
        """Collect articles from all active collectors"""
        
        all_articles = []
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days_back)
        
        if parallel and len(self.active_collectors) > 1:
            # Collect in parallel
            with ThreadPoolExecutor(max_workers=len(self.active_collectors)) as executor:
                future_to_collector = {}
                
                for collector_name in self.active_collectors:
                    collector = self.collectors[collector_name]
                    
                    if collector_name == 'newsapi':
                        future = executor.submit(
                            collector.fetch_articles,
                            topic=topic,
                            from_date=start_date,
                            to_date=end_date,
                            limit=limit_per_source
                        )
                    elif collector_name == 'rss':
                        future = executor.submit(
                            collector.fetch_articles,
                            topic=topic,
                            limit=limit_per_source
                        )
                    else:
                        future = executor.submit(
                            collector.fetch_articles,
                            urls=[],  # No URLs provided for general collection
                            limit=limit_per_source
                        )
                    
                    future_to_collector[future] = collector_name
                
                for future in as_completed(future_to_collector):
                    collector_name = future_to_collector[future]
                    try:
                        articles = future.result(timeout=30)
                        all_articles.extend(articles)
                        self.logger.info(f"{collector_name}: collected {len(articles)} articles")
                    except Exception as e:
                        self.logger.error(f"{collector_name} failed: {e}")
        
        else:
            # Collect sequentially
            for collector_name in self.active_collectors:
                collector = self.collectors[collector_name]
                
                try:
                    if collector_name == 'newsapi':
                        articles = collector.fetch_articles(
                            topic=topic,
                            from_date=start_date,
                            to_date=end_date,
                            limit=limit_per_source
                        )
                    elif collector_name == 'rss':
                        articles = collector.fetch_articles(
                            topic=topic,
                            limit=limit_per_source
                        )
                    else:
                        articles = collector.fetch_articles(
                            urls=[],
                            limit=limit_per_source
                        )
                    
                    all_articles.extend(articles)
                    self.logger.info(f"{collector_name}: collected {len(articles)} articles")
                    
                except Exception as e:
                    self.logger.error(f"{collector_name} failed: {e}")
        
        # Also collect headlines if requested
        if include_headlines and 'newsapi' in self.collectors:
            try:
                headlines = self.collectors['newsapi'].get_top_headlines(limit=limit_per_source)
                all_articles.extend(headlines)
                self.logger.info(f"headlines: collected {len(headlines)} articles")
            except Exception as e:
                self.logger.error(f"Headlines collection failed: {e}")
        
        # Remove duplicates (by URL)
        unique_articles = {}
        for article in all_articles:
            url = article['url']
            if url not in unique_articles:
                unique_articles[url] = article
        
        result = list(unique_articles.values())
        self.logger.info(f"Total unique articles collected: {len(result)}")
        
        return result
    
    def collect_from_source(self,
                           source: str,
                           topic: Optional[str] = None,
                           **kwargs) -> List[Dict[str, Any]]:
        """Collect from a specific source"""
        
        if source not in self.collectors:
            self.logger.error(f"Unknown source: {source}. Available: {list(self.collectors.keys())}")
            return []
        
        collector = self.collectors[source]
        
        try:
            if source == 'newsapi':
                if kwargs.get('headlines', False):
                    return collector.get_top_headlines(
                        country=kwargs.get('country', 'us'),
                        category=kwargs.get('category'),
                        limit=kwargs.get('limit', 50)
                    )
                else:
                    return collector.fetch_articles(
                        topic=topic or kwargs.get('query', ''),
                        from_date=kwargs.get('from_date'),
                        to_date=kwargs.get('to_date'),
                        limit=kwargs.get('limit', 50),
                        sources=kwargs.get('sources')
                    )
            
            elif source == 'rss':
                return collector.fetch_articles(
                    topic=topic,
                    limit=kwargs.get('limit', 50),
                    sources=kwargs.get('rss_sources')
                )
            
            elif source == 'scraper':
                urls = kwargs.get('urls', [])
                if urls:
                    return collector.fetch_articles(urls=urls)
                else:
                    self.logger.warning("No URLs provided for scraper")
                    return []
            
            return []
            
        except Exception as e:
            self.logger.error(f"Collection from {source} failed: {e}")
            return []
    
    def collect_multiple_topics(self, 
                               topics: List[str],
                               days_back: int = 1,
                               limit_per_topic: int = 20) -> Dict[str, List[Dict]]:
        """Collect articles for multiple topics"""
        
        results = {}
        
        for topic in topics:
            self.logger.info(f"Collecting for topic: {topic}")
            articles = self.collect_all(
                topic=topic,
                days_back=days_back,
                limit_per_source=limit_per_topic
            )
            results[topic] = articles
        
        return results
    
    def get_collector_stats(self) -> Dict[str, Any]:
        """Get statistics about collectors"""
        stats = {
            'active_collectors': self.active_collectors,
            'total_collectors': len(self.collectors),
            'collector_status': {}
        }
        
        for name, collector in self.collectors.items():
            stats['collector_status'][name] = {
                'active': name in self.active_collectors,
                'type': collector.__class__.__name__
            }
        
        return stats
    
    def add_collector(self, name: str, collector):
        """Add a custom collector"""
        self.collectors[name] = collector
        if name not in self.active_collectors:
            self.active_collectors.append(name)
        self.logger.info(f"Added collector: {name}")
    
    def remove_collector(self, name: str):
        """Remove a collector"""
        if name in self.collectors:
            del self.collectors[name]
            if name in self.active_collectors:
                self.active_collectors.remove(name)
            self.logger.info(f"Removed collector: {name}")
    
    def enable_collector(self, name: str):
        """Enable a collector"""
        if name in self.collectors and name not in self.active_collectors:
            self.active_collectors.append(name)
            self.logger.info(f"Enabled collector: {name}")
    
    def disable_collector(self, name: str):
        """Disable a collector"""
        if name in self.active_collectors:
            self.active_collectors.remove(name)
            self.logger.info(f"Disabled collector: {name}")