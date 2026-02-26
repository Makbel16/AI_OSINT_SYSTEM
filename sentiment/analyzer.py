from typing import Dict, Any, Optional, List, Union
from .vader_analyzer import VaderAnalyzer
from .textblob_analyzer import TextBlobAnalyzer
from .base import BaseSentimentAnalyzer
from utils.helpers import setup_logging
from config.settings import Config

class SentimentAnalyzer:
    """Main sentiment analyzer that orchestrates different analyzers"""
    
    def __init__(self, model_name: Optional[str] = None):
        self.logger = setup_logging('sentiment')
        
        # Initialize available analyzers
        self.analyzers: Dict[str, BaseSentimentAnalyzer] = {
            'vader': VaderAnalyzer(),
            'textblob': TextBlobAnalyzer()
        }
        
        # Set active model
        self.model_name = model_name or Config.SENTIMENT_MODEL
        self.active_analyzer = self.analyzers.get(
            self.model_name, 
            self.analyzers['vader']
        )
        
        self.logger.info(f"Initialized sentiment analyzer with model: {self.model_name}")
        self.logger.info(f"Available models: {', '.join(self.analyzers.keys())}")
    
    def analyze(self, text: str) -> Dict[str, Any]:
        """Analyze sentiment using active analyzer"""
        if not text or not isinstance(text, str):
            self.logger.warning("Invalid input text")
            return {
                'polarity': 0.0,
                'subjectivity': 0.5,
                'class': 'neutral',
                'confidence': 0.0,
                'analyzer': self.model_name,
                'error': 'Invalid input'
            }
        
        try:
            result = self.active_analyzer.analyze(text)
            result['model_used'] = self.model_name
            return result
        except Exception as e:
            self.logger.error(f"Analysis failed: {e}")
            return {
                'polarity': 0.0,
                'subjectivity': 0.5,
                'class': 'neutral',
                'confidence': 0.0,
                'analyzer': self.model_name,
                'error': str(e)
            }
    
    def analyze_with_all(self, text: str) -> Dict[str, Any]:
        """Analyze with all available analyzers and aggregate results"""
        
        results = {}
        polarities = []
        confidences = []
        
        for name, analyzer in self.analyzers.items():
            try:
                result = analyzer.analyze(text)
                results[name] = result
                polarities.append(result['polarity'])
                confidences.append(result.get('confidence', 0.5))
            except Exception as e:
                self.logger.error(f"{name} failed: {e}")
                results[name] = {'error': str(e)}
        
        if not polarities:
            return {
                'polarity': 0.0,
                'class': 'neutral',
                'confidence': 0.0,
                'analyzer': 'ensemble',
                'individual_results': results
            }
        
        # Calculate aggregate statistics
        from statistics import mean, stdev
        
        avg_polarity = mean(polarities)
        avg_confidence = mean(confidences)
        
        # Calculate agreement between analyzers
        agreement = 1.0
        if len(polarities) > 1:
            try:
                polarity_std = stdev(polarities)
                agreement = 1.0 - min(polarity_std, 1.0)
            except:
                agreement = 0.5
        
        aggregated = {
            'polarity': round(avg_polarity, 3),
            'polarity_std': round(stdev(polarities), 3) if len(polarities) > 1 else 0,
            'confidence': round(avg_confidence, 3),
            'agreement': round(agreement, 3),
            'class': self.active_analyzer.classify_sentiment(avg_polarity),
            'individual_results': results,
            'analyzer': 'ensemble',
            'models_used': list(results.keys())
        }
        
        return aggregated
    
    def analyze_article(self, title: str, content: str = "") -> Dict[str, Any]:
        """Analyze full article (title + content)"""
        
        # Combine title and content with appropriate weighting
        full_text = title
        if content:
            full_text += " " + content
        
        # Analyze full text
        result = self.analyze(full_text)
        
        # Also analyze title separately for comparison
        title_result = self.analyze(title)
        result['title_sentiment'] = title_result
        
        # Add article metadata
        result['title_length'] = len(title.split())
        result['content_length'] = len(content.split()) if content else 0
        
        return result
    
    def analyze_batch(self, texts: List[str]) -> List[Dict[str, Any]]:
        """Analyze multiple texts"""
        results = []
        for i, text in enumerate(texts):
            self.logger.debug(f"Analyzing text {i+1}/{len(texts)}")
            results.append(self.analyze(text))
        return results
    
    def switch_model(self, model_name: str) -> bool:
        """Switch the active model"""
        if model_name in self.analyzers:
            self.model_name = model_name
            self.active_analyzer = self.analyzers[model_name]
            self.logger.info(f"Switched to model: {model_name}")
            return True
        else:
            self.logger.error(f"Unknown model: {model_name}. Available: {list(self.analyzers.keys())}")
            return False
    
    def get_available_models(self) -> List[str]:
        """Get list of available models"""
        return list(self.analyzers.keys())
    
    def get_model_info(self, model_name: Optional[str] = None) -> Dict:
        """Get information about a specific model"""
        if model_name and model_name in self.analyzers:
            analyzer = self.analyzers[model_name]
            return {
                'name': model_name,
                'type': analyzer.__class__.__name__,
                'active': model_name == self.model_name
            }
        elif not model_name:
            return {
                'active_model': self.model_name,
                'available_models': [
                    {
                        'name': name,
                        'type': analyzer.__class__.__name__,
                        'active': name == self.model_name
                    }
                    for name, analyzer in self.analyzers.items()
                ]
            }
        else:
            return {'error': f'Model {model_name} not found'}
    
    def compare_models(self, text: str) -> Dict:
        """Compare all models on the same text"""
        results = {}
        
        for name, analyzer in self.analyzers.items():
            try:
                results[name] = analyzer.analyze(text)
            except Exception as e:
                results[name] = {'error': str(e)}
        
        return {
            'text': text[:100] + '...' if len(text) > 100 else text,
            'results': results,
            'consensus': self._get_consensus(results)
        }
    
    def _get_consensus(self, results: Dict) -> str:
        """Get consensus sentiment from multiple models"""
        classes = []
        for result in results.values():
            if 'class' in result:
                classes.append(result['class'])
        
        if not classes:
            return 'unknown'
        
        # Count votes
        from collections import Counter
        vote_count = Counter(classes)
        most_common = vote_count.most_common(1)
        
        if most_common:
            return most_common[0][0]
        return 'neutral'
    
    def analyze_with_threshold(self, text: str, threshold: float = 0.2) -> Dict:
        """Analyze with confidence threshold"""
        result = self.analyze(text)
        
        if result.get('confidence', 0) < threshold:
            result['class'] = 'uncertain'
            result['note'] = f'Confidence ({result["confidence"]}) below threshold ({threshold})'
        
        return result