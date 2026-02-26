#!/usr/bin/env python
"""Initialize database and create tables"""
import sys
import os

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import DatabaseManager
from utils.helpers import setup_logging
from sqlalchemy import text

logger = setup_logging('init_db', 'init_db.log')

def init_database():
    """Initialize the database"""
    try:
        logger.info("Initializing database...")
        db = DatabaseManager()
        # Use ASCII-only symbols for Windows
        logger.info("++ Database initialized successfully! ++")
        
        # Test connection using text() for raw SQL
        with db.session_scope() as session:
            # Use text() for raw SQL queries
            result = session.execute(text("SELECT 1")).scalar()
            logger.info(f"++ Database connection test passed: {result} ++")
        
        return True
    except Exception as e:
        logger.error(f"XX Database initialization failed: {e} XX")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = init_database()
    sys.exit(0 if success else 1)