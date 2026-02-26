import re
from typing import List, Tuple, Dict, Any, Optional
from collections import Counter
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize, sent_tokenize
import emoji
import logging

logger = logging.getLogger(__name__)

class SentimentUtils:
    """Utility functions for sentiment analysis"""
    
    def __init__(self):
        # Download required NLTK data
        self._download_nltk_data()
        
        self.stop_words = set(stopwords.words('english'))
        
        # Emotion lexicon
        self.emotion_words = {
            'joy': ['happy', 'great', 'excellent', 'wonderful', 'love', 'amazing', 
                   'fantastic', 'delighted', 'pleased', 'glad', 'joy', 'celebration'],
            'sadness': ['sad', 'unhappy', 'terrible', 'awful', 'hate', 'disappointed',
                       'heartbroken', 'grief', 'sorrow', 'depressing', 'miserable'],
            'anger': ['angry', 'furious', 'outrage', 'protest', 'attack', 'violent',
                     'hate', 'rage', 'annoyed', 'frustrated', 'irritated'],
            'fear': ['afraid', 'scared', 'fear', 'threat', 'danger', 'terrified',
                    'anxious', 'worried', 'panic', 'alarming'],
            'surprise': ['surprise', 'shock', 'unexpected', 'amazing', 'astonishing',
                        'stunning', 'remarkable', 'extraordinary'],
            'trust': ['trust', 'believe', 'confidence', 'reliable', 'honest',
                     'faith', 'loyal', 'integrity']
        }
        
        logger.info("SentimentUtils initialized")
    
    def _download_nltk_data(self):
        """Download required NLTK data"""
        required_packages = [
            'punkt',
            'stopwords',
            'averaged_perceptron_tagger',
            'wordnet'
        ]
        
        for package in required_packages:
            try:
                nltk.data.find(f'tokenizers/{package}')
            except LookupError:
                nltk.download(package)
    
    def extract_emojis(self, text: str) -> List[str]:
        """Extract emojis from text"""
        return [char for char in text if char in emoji.EMOJI_DATA]
    
    def extract_hashtags(self, text: str) -> List[str]:
        """Extract hashtags from text"""
        hashtag_pattern = r'#(\w+)'
        return re.findall(hashtag_pattern, text)
    
    def extract_mentions(self, text: str) -> List[str]:
        """Extract mentions from text"""
        mention_pattern = r'@(\w+)'
        return re.findall(mention_pattern, text)
    
    def extract_urls(self, text: str) -> List[str]:
        """Extract URLs from text"""
        url_pattern = r'https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+[/\w\.-]*'
        return re.findall(url_pattern, text)
    
    def get_keywords(self, text: str, top_n: int = 10) -> List[Tuple[str, int]]:
        """Extract most common keywords"""
        try:
            # Tokenize and clean
            words = word_tokenize(text.lower())
            
            # Remove stopwords and punctuation
            words = [w for w in words if w.isalnum() and w not in self.stop_words and len(w) > 2]
            
            # Count frequencies
            word_freq = Counter(words)
            
            return word_freq.most_common(top_n)
            
        except Exception as e:
            logger.error(f"Keyword extraction failed: {e}")
            return []
    
    def extract_noun_phrases(self, text: str) -> List[str]:
        """Extract noun phrases from text"""
        try:
            tokens = word_tokenize(text)
            tagged = nltk.pos_tag(tokens)
            
            # Simple noun phrase extraction (adjective + noun)
            noun_phrases = []
            current_phrase = []
            
            for word, tag in tagged:
                if tag.startswith('NN') or tag.startswith('JJ'):
                    current_phrase.append(word)
                else:
                    if current_phrase:
                        noun_phrases.append(' '.join(current_phrase))
                        current_phrase = []
            
            if current_phrase:
                noun_phrases.append(' '.join(current_phrase))
            
            return noun_phrases
            
        except Exception as e:
            logger.error(f"Noun phrase extraction failed: {e}")
            return []
    
    def sentiment_to_emoji(self, sentiment_class: str) -> str:
        """Convert sentiment class to emoji"""
        emoji_map = {
            'positive': '😊',
            'neutral': '😐',
            'negative': '😞',
            'uncertain': '🤔'
        }
        return emoji_map.get(sentiment_class, '😐')
    
    def sentiment_to_color(self, sentiment_class: str) -> str:
        """Convert sentiment class to color hex"""
        color_map = {
            'positive': '#00C853',  # Green
            'neutral': '#FFC107',    # Yellow
            'negative': '#D32F2F',    # Red
            'uncertain': '#9E9E9E'    # Gray
        }
        return color_map.get(sentiment_class, '#9E9E9E')
    
    def sentiment_to_score(self, sentiment_class: str) -> int:
        """Convert sentiment class to numerical score"""
        score_map = {
            'positive': 1,
            'neutral': 0,
            'negative': -1,
            'uncertain': 0
        }
        return score_map.get(sentiment_class, 0)
    
    def calculate_trend(self, 
                       sentiments: List[Dict[str, Any]], 
                       window: int = 5) -> List[float]:
        """Calculate sentiment trend over time"""
        
        if len(sentiments) < window:
            return [s.get('polarity', 0) for s in sentiments]
        
        # Simple moving average
        polarities = [s.get('polarity', 0) for s in sentiments]
        trend = []
        
        for i in range(len(polarities)):
            start = max(0, i - window + 1)
            end = i + 1
            avg = sum(polarities[start:end]) / (end - start)
            trend.append(round(avg, 3))
        
        return trend
    
    def detect_emotion(self, text: str) -> Dict[str, float]:
        """Detect basic emotions in text"""
        text_lower = text.lower()
        words = text_lower.split()
        
        emotions = {}
        total_matches = 0
        
        for emotion, keywords in self.emotion_words.items():
            matches = 0
            for keyword in keywords:
                matches += text_lower.count(keyword)
            
            # Normalize by text length
            score = matches / len(words) if words else 0
            emotions[emotion] = round(score, 4)
            total_matches += matches
        
        # Add dominant emotion
        if emotions:
            dominant = max(emotions.items(), key=lambda x: x[1])
            emotions['dominant'] = dominant[0]
        else:
            emotions['dominant'] = 'neutral'
        
        return emotions
    
    def get_sentiment_distribution(self, sentiments: List[Dict]) -> Dict[str, int]:
        """Get distribution of sentiment classes"""
        distribution = {'positive': 0, 'neutral': 0, 'negative': 0}
        
        for s in sentiments:
            class_name = s.get('class', 'neutral')
            if class_name in distribution:
                distribution[class_name] += 1
        
        return distribution
    
    def calculate_average_polarity(self, sentiments: List[Dict]) -> float:
        """Calculate average polarity from list of sentiments"""
        polarities = [s.get('polarity', 0) for s in sentiments if 'polarity' in s]
        if not polarities:
            return 0.0
        return round(sum(polarities) / len(polarities), 3)
    
    def get_most_positive_negative(self, sentiments: List[Dict], top_n: int = 5) -> Dict:
        """Get most positive and most negative items"""
        if not sentiments:
            return {'positive': [], 'negative': []}
        
        # Sort by polarity
        sorted_items = sorted(sentiments, key=lambda x: x.get('polarity', 0))
        
        return {
            'most_negative': sorted_items[:top_n],
            'most_positive': sorted_items[-top_n:][::-1]
        }
    
    def analyze_sentence_by_sentence(self, text: str) -> List[Dict]:
        """Analyze sentiment sentence by sentence"""
        try:
            sentences = sent_tokenize(text)
            results = []
            
            for i, sentence in enumerate(sentences):
                if len(sentence.strip()) > 10:  # Skip very short sentences
                    results.append({
                        'sentence_index': i,
                        'sentence': sentence[:100] + '...' if len(sentence) > 100 else sentence,
                        'length': len(sentence.split()),
                        'emotions': self.detect_emotion(sentence)
                    })
            
            return results
            
        except Exception as e:
            logger.error(f"Sentence analysis failed: {e}")
            return []
    
    def get_readability_score(self, text: str) -> Dict:
        """Calculate basic readability metrics"""
        try:
            words = word_tokenize(text)
            sentences = sent_tokenize(text)
            
            if not words or not sentences:
                return {'error': 'Text too short'}
            
            word_count = len(words)
            sentence_count = len(sentences)
            avg_word_length = sum(len(w) for w in words) / word_count
            
            # Simple readability score (lower = easier to read)
            readability = (word_count / sentence_count) * avg_word_length
            
            return {
                'word_count': word_count,
                'sentence_count': sentence_count,
                'avg_words_per_sentence': round(word_count / sentence_count, 2),
                'avg_word_length': round(avg_word_length, 2),
                'readability_score': round(readability, 2)
            }
            
        except Exception as e:
            logger.error(f"Readability calculation failed: {e}")
            return {}
    
    def extract_sentiment_features(self, text: str) -> Dict:
        """Extract all sentiment-related features"""
        return {
            'word_count': len(text.split()),
            'char_count': len(text),
            'sentence_count': len(sent_tokenize(text)),
            'emojis': self.extract_emojis(text),
            'hashtags': self.extract_hashtags(text),
            'mentions': self.extract_mentions(text),
            'urls': self.extract_urls(text),
            'keywords': self.get_keywords(text, top_n=5),
            'emotions': self.detect_emotion(text),
            'noun_phrases': self.extract_noun_phrases(text)[:5]
        }

# Create singleton instance
sentiment_utils = SentimentUtils()