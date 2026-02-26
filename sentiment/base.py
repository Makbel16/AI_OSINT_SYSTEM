from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from utils.helpers import clean_text, setup_logging

class BaseSentimentAnalyzer(ABC):
    """Abstract base class for sentiment analyzers"""
    
    def __init__(self, name: str):
        self.name = name
        self.logger = setup_logging(f'sentiment.{name}')
    
    @abstractmethod
    def analyze(self, text: str) -> Dict[str, Any]:
        """Analyze sentiment of text"""
        pass
    
    def preprocess(self, text: str) -> str:
        """Preprocess text before analysis"""
        return clean_text(text)
    
    def classify_sentiment(self, polarity: float) -> str:
        """Classify polarity into sentiment class"""
        if polarity >= 0.05:
            return 'positive'
        elif polarity <= -0.05:
            return 'negative'
        else:
            return 'neutral'
    
    def normalize_result(self, 
                        polarity: float, 
                        subjectivity: float = 0.5,
                        confidence: float = 0.8,
                        **kwargs) -> Dict[str, Any]:
        """Normalize analysis result to standard format"""
        return {
            'polarity': round(polarity, 3),
            'subjectivity': round(subjectivity, 3),
            'class': self.classify_sentiment(polarity),
            'confidence': round(confidence, 3),
            'analyzer': self.name,
            **kwargs
        }
    
    def validate_input(self, text: Optional[str]) -> bool:
        """Validate input text"""
        if not text or not isinstance(text, str):
            return False
        if len(text.strip()) < 3:
            return False
        return True