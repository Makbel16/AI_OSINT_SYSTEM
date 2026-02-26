from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from .base import BaseSentimentAnalyzer
from typing import Dict, Any, List
import nltk

class VaderAnalyzer(BaseSentimentAnalyzer):
    """VADER sentiment analyzer - good for social media and short text"""
    
    def __init__(self):
        super().__init__('vader')
        
        # Download VADER lexicon if needed
        try:
            nltk.data.find('vader_lexicon')
        except LookupError:
            nltk.download('vader_lexicon')
        
        self.analyzer = SentimentIntensityAnalyzer()
        print("VADER analyzer initialized")  # Using print instead of logger for debugging
    
    def analyze(self, text: str) -> Dict[str, Any]:
        """Analyze sentiment using VADER"""
        
        if not self.validate_input(text):
            return self.normalize_result(0.0, 0.5, 0.0, error="Invalid input")
        
        # Preprocess
        cleaned_text = self.preprocess(text)
        
        try:
            # Get sentiment scores
            scores = self.analyzer.polarity_scores(cleaned_text)
            
            # VADER provides compound score (-1 to 1)
            compound = scores['compound']
            
            # Calculate subjectivity based on neutral score
            neutral = scores['neu']
            subjectivity = 1.0 - neutral
            
            # Confidence based on positive+negative magnitude
            confidence = abs(compound) + (scores['pos'] + scores['neg'])
            confidence = min(confidence, 1.0)
            
            # Add confidence floor
            if len(cleaned_text.split()) < 5:
                confidence *= 0.7  # Lower confidence for very short texts
            
            return self.normalize_result(
                polarity=compound,
                subjectivity=subjectivity,
                confidence=confidence,
                detailed_scores={
                    'positive': scores['pos'],
                    'negative': scores['neg'],
                    'neutral': scores['neu']
                }
            )
            
        except Exception as e:
            print(f"VADER analysis failed: {e}")
            return self.normalize_result(0.0, 0.5, 0.0, error=str(e))
    
    def analyze_batch(self, texts: List[str]) -> List[Dict[str, Any]]:
        """Analyze multiple texts"""
        return [self.analyze(text) for text in texts]
    
    def get_sentiment_scores(self, text: str) -> Dict[str, float]:
        """Get raw VADER scores"""
        if not self.validate_input(text):
            return {'pos': 0, 'neg': 0, 'neu': 1, 'compound': 0}
        
        cleaned_text = self.preprocess(text)
        return self.analyzer.polarity_scores(cleaned_text)