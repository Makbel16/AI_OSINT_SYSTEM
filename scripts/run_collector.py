#!/usr/bin/env python
"""Manual script to run news collection"""
import sys
import os
import argparse
from datetime import datetime, timedelta
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from collector import NewsAPICollector, RSSCollector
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
    sentiment = SentimentAnalyzer()
    
    # Try NewsAPI first
    logger.info("Attempting to use NewsAPI...")
    newsapi_collector = NewsAPICollector()
    
    articles = []
    
    if newsapi_collector.api_key:
        logger.info("NewsAPI key found, attempting to fetch articles...")
        end_date = datetime.now()
        start_date = end_date - timedelta(days=args.days)
        
        try:
            articles = newsapi_collector.fetch_articles(
                topic=args.topic,
                from_date=start_date,
                to_date=end_date,
                limit=args.limit
            )
            logger.info(f"NewsAPI returned {len(articles)} articles")
        except Exception as e:
            logger.error(f"NewsAPI failed: {e}")
            articles = []
    else:
        logger.warning("No NewsAPI key found in .env file")
    
    # If NewsAPI didn't work, try RSS
    if not articles:
        logger.info("Falling back to RSS collector (no API key needed)...")
        try:
            rss_collector = RSSCollector()
            articles = rss_collector.fetch_articles(
                topic=args.topic,
                limit=args.limit
            )
            logger.info(f"RSS collector returned {len(articles)} articles")
        except Exception as e:
            logger.error(f"RSS collector failed: {e}")
    
    if not articles:
        logger.warning("No articles collected from any source.")
        return
    
    logger.info(f"Total articles collected: {len(articles)}")
    
    # Process each article - FIXED VERSION
    successful = 0
    for i, article in enumerate(articles):
        try:
            logger.info(f"Processing article {i+1}/{len(articles)}: {article['title'][:50]}...")
            
            # Save to database and get article ID
            article_id = db.generate_article_id(article['url'])
            
            # Check if article already exists
            existing = None
            with db.session_scope() as session:
                from database.models import NewsArticle
                existing = session.query(NewsArticle).filter_by(id=article_id).first()
            
            if existing:
                logger.info(f"  Article already exists, skipping...")
                successful += 1
                continue
            
            # Save new article
            with db.session_scope() as session:
                from database.models import NewsArticle
                new_article = NewsArticle(
                    id=article_id,
                    title=article.get('title', ''),
                    content=article.get('content', ''),
                    summary=article.get('summary', '') or article.get('content', '')[:200],
                    url=article['url'],
                    source=article.get('source', 'unknown'),
                    author=article.get('author', ''),
                    published_at=article.get('published_at', datetime.now()),
                    category=article.get('category', 'general'),
                    language=article.get('language', 'en'),
                    image_url=article.get('image_url', '')
                )
                session.add(new_article)
                session.flush()  # This assigns the ID without committing
                article_id = new_article.id
            
            # Analyze sentiment (outside the session)
            text_to_analyze = article['title'] + " " + article.get('content', '')[:500]
            sentiment_result = sentiment.analyze(text_to_analyze)
            
            # Save sentiment in a new session
            with db.session_scope() as session:
                from database.models import SentimentAnalysis, SentimentClass
                sentiment_entry = SentimentAnalysis(
                    article_id=article_id,
                    polarity=sentiment_result['polarity'],
                    subjectivity=sentiment_result.get('subjectivity', 0.5),
                    sentiment_class=SentimentClass(sentiment_result['class']),
                    confidence=sentiment_result.get('confidence', 0.8)
                )
                session.add(sentiment_entry)
            
            logger.info(f"  ✅ Saved article with sentiment: {sentiment_result['class']} (polarity: {sentiment_result['polarity']:.2f})")
            successful += 1
            
        except Exception as e:
            logger.error(f"Error processing article: {e}")
            import traceback
            traceback.print_exc()
    
    # Get and log database stats
    stats = db.get_database_stats()
    logger.info(f"Database now has {stats['total_articles']} total articles")
    logger.info(f"Collection completed! Successfully processed {successful}/{len(articles)} articles")

if __name__ == "__main__":
    main()