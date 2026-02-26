#!/usr/bin/env python
"""Manual script to run news collection"""
import sys
import os
import argparse
from datetime import datetime, timedelta
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from collector import NewsAPICollector
from database import DatabaseManager
from sentiment import SentimentAnalyzer
from utils.helpers import setup_logging

logger = setup_logging('collector', 'collector.log')

def main():
    parser = argparse.ArgumentParser(description='Run news collection')
    parser.add_argument('--topic', type=str, default='technology',
                       help='Topic to search for')
    parser.add_argument('--days', type=int, default=1,
                       help='Days back to collect')
    parser.add_argument('--limit', type=int, default=50,
                       help='Maximum articles to collect')
    
    args = parser.parse_args()
    
    logger.info(f"Starting collection for topic: {args.topic}, days: {args.days}")
    
    # Initialize components
    db = DatabaseManager()
    collector = NewsAPICollector()
    sentiment = SentimentAnalyzer()
    
    # Check if NewsAPI is configured
    if not collector.api_key:
        logger.error("NewsAPI key not configured. Please set NEWSAPI_KEY in .env file")
        logger.info("Will attempt to use RSS feeds instead...")
        
        # Try using RSS collector as fallback
        try:
            from collector import RSSCollector
            collector = RSSCollector()
            logger.info("Switched to RSS collector")
        except ImportError:
            logger.error("Could not initialize RSS collector")
            return
    
    # Calculate date range
    end_date = datetime.now()
    start_date = end_date - timedelta(days=args.days)
    
    # Collect articles using the correct method name (fetch_articles, not search_news)
    logger.info(f"Fetching articles for topic: {args.topic}")
    
    if isinstance(collector, NewsAPICollector):
        articles = collector.fetch_articles(
            topic=args.topic,
            from_date=start_date,
            to_date=end_date,
            limit=args.limit
        )
    else:  # RSSCollector
        articles = collector.fetch_articles(
            topic=args.topic,
            limit=args.limit
        )
    
    logger.info(f"Collected {len(articles)} articles")
    
    if not articles:
        logger.warning("No articles collected. Check your API key or internet connection.")
        return
    
    # Process each article
    successful = 0
    for i, article in enumerate(articles):
        try:
            logger.info(f"Processing article {i+1}/{len(articles)}: {article['title'][:50]}...")
            
            # Save to database
            db_article = db.save_article(article)
            
            if not db_article:
                logger.warning(f"Failed to save article to database")
                continue
            
            # Analyze sentiment
            text_to_analyze = article['title'] + " " + article.get('content', '')[:500]
            sentiment_result = sentiment.analyze(text_to_analyze)
            
            # Save sentiment
            db.save_sentiment(db_article.id, sentiment_result)
            
            logger.info(f"  ✅ Sentiment: {sentiment_result['class']} (polarity: {sentiment_result['polarity']:.2f})")
            successful += 1
            
        except Exception as e:
            logger.error(f"Error processing article: {e}")
    
    logger.info(f"Collection completed! Successfully processed {successful}/{len(articles)} articles")

if __name__ == "__main__":
    main()