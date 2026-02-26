from textblob import TextBlob
import nltk
from .base import BaseSentimentAnalyzer
from typing import Dict, Any, List

class TextBlobAnalyzer(BaseSentimentAnalyzer):
    """TextBlob sentiment analyzer - good for general text"""
    
    def __init__(self):
        super().__init__('textblob')
        
        # Download required NLTK data
        try:
            nltk.data.find('tokenizers/punkt')
        except LookupError:
            nltk.download('punkt')
        
        self.logger.info("TextBlob analyzer initialized")
    
    def analyze(self, text: str) -> Dict[str, Any]:
        """Analyze sentiment using TextBlob"""
        
        if not self.validate_input(text):
            return self.normalize_result(0.0, 0.5, 0.0, error="Invalid input")
        
        # Preprocess
        cleaned_text = self.preprocess(text)
        
        try:
            # Create TextBlob object
            blob = TextBlob(cleaned_text)
            
            # Get sentiment
            polarity = blob.sentiment.polarity
            subjectivity = blob.sentiment.subjectivity
            
            # Calculate confidence based on:
            # - Text length (longer texts = more confidence)
            # - Subjectivity (clear subjectivity = more confidence)
            # - Polarity magnitude
            text_length = len(cleaned_text.split())
            length_factor = min(text_length / 100, 1.0)  # Cap at 100 words
            
            confidence = (abs(polarity) + subjectivity) / 2 * length_factor
            confidence = min(max(confidence, 0.3), 0.95)  # Bounds
            
            # Get sentence-level analysis for detailed breakdown
            sentences = []
            for i, sentence in enumerate(blob.sentences):
                if i < 5:  # Limit to first 5 sentences
                    sentences.append({
                        'text': str(sentence)[:100],
                        'polarity': sentence.sentiment.polarity,
                        'subjectivity': sentence.sentiment.subjectivity
                    })
            
            # Extract noun phrases
            noun_phrases = [str(np) for np in blob.noun_phrases][:10]
            
            return self.normalize_result(
                polarity=polarity,
                subjectivity=subjectivity,
                confidence=confidence,
                sentences=sentences,
                noun_phrases=noun_phrases,
                word_count=len(cleaned_text.split())
            )
            
        except Exception as e:
            self.logger.error(f"TextBlob analysis failed: {e}")
            return self.normalize_result(0.0, 0.5, 0.0, error=str(e))
    
    def analyze_batch(self, texts: List[str]) -> List[Dict[str, Any]]:
        """Analyze multiple texts"""
        return [self.analyze(text) for text in texts]
    
    def analyze_phrases(self, text: str) -> List[Dict]:
        """Extract and analyze key phrases"""
        try:
            blob = TextBlob(text)
            phrases = []
            
            for np in blob.noun_phrases[:10]:
                phrase_blob = TextBlob(str(np))
                phrases.append({
                    'phrase': str(np),
                    'polarity': phrase_blob.sentiment.polarity,
                    'subjectivity': phrase_blob.sentiment.subjectivity
                })
            
            return phrases
            
        except Exception as e:
            self.logger.error(f"Phrase analysis failed: {e}")
            return []