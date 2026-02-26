import os
from dotenv import load_dotenv
from pathlib import Path
from typing import Optional

# Load environment variables
load_dotenv()

# Base directory
BASE_DIR = Path(__file__).resolve().parent.parent

class Config:
    # API Keys
    NEWSAPI_KEY: str = os.getenv('NEWSAPI_KEY', '')
    OPENAI_API_KEY: Optional[str] = os.getenv('OPENAI_API_KEY')
    
    # Database
    DATABASE_URL: str = os.getenv('DATABASE_URL', f'sqlite:///{BASE_DIR}/osint.db')
    
    # Application
    DEBUG: bool = os.getenv('DEBUG', 'False').lower() == 'true'
    SECRET_KEY: str = os.getenv('SECRET_KEY', 'default-secret-key-change-in-production')
    LOG_LEVEL: str = os.getenv('LOG_LEVEL', 'INFO')
    PORT: int = int(os.getenv('PORT', '8000'))
    HOST: str = os.getenv('HOST', '0.0.0.0')
    
    # Collection Settings
    MAX_ARTICLES_PER_RUN: int = 100
    REQUEST_TIMEOUT: int = 10
    USER_AGENT: str = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    
    # Sentiment Analysis
    SENTIMENT_MODEL: str = 'vader'  # Options: 'vader', 'textblob', 'finbert'
    
    # RAG Settings
    EMBEDDING_MODEL: str = 'all-MiniLM-L6-v2'
    VECTOR_DB_PATH: str = str(BASE_DIR / 'data' / 'vectors')
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 50
    TOP_K_RESULTS: int = 5
    
    # Paths
    DATA_DIR: Path = BASE_DIR / 'data'
    LOGS_DIR: Path = BASE_DIR / 'logs'
    VECTOR_DIR: Path = BASE_DIR / 'data' / 'vectors'
    
    @classmethod
    def setup_directories(cls):
        """Create necessary directories"""
        directories = [
            cls.DATA_DIR,
            cls.VECTOR_DIR,
            cls.LOGS_DIR,
        ]
        for directory in directories:
            directory.mkdir(parents=True, exist_ok=True)
    
    @classmethod
    def is_newsapi_configured(cls) -> bool:
        """Check if NewsAPI is configured"""
        return bool(cls.NEWSAPI_KEY)
    
    @classmethod
    def is_openai_configured(cls) -> bool:
        """Check if OpenAI is configured"""
        return bool(cls.OPENAI_API_KEY)

# Run setup
Config.setup_directories()