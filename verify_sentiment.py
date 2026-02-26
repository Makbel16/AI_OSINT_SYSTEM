import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent))

print("="*60)
print("VERIFYING SENTIMENT MODULE")
print("="*60)

# Check if all required files exist
required_files = [
    "sentiment/__init__.py",
    "sentiment/base.py",
    "sentiment/vader_analyzer.py",
    "sentiment/textblob_analyzer.py",
    "sentiment/analyzer.py",
    "sentiment/utils.py"
]

print("\n📁 Checking files:")
for file_path in required_files:
    full_path = Path(file_path)
    if full_path.exists():
        print(f"  ✅ {file_path} exists")
    else:
        print(f"  ❌ {file_path} MISSING")

# Test imports
print("\n📦 Testing imports:")
try:
    from sentiment import VaderAnalyzer, TextBlobAnalyzer, SentimentAnalyzer, sentiment_utils
    print("  ✅ Successfully imported from sentiment module")
except Exception as e:
    print(f"  ❌ Import failed: {e}")

# Test VaderAnalyzer
print("\n🧪 Testing VaderAnalyzer:")
try:
    from sentiment import VaderAnalyzer
    vader = VaderAnalyzer()
    result = vader.analyze("This is a great day!")
    print(f"  ✅ VaderAnalyzer working")
    print(f"     Result: {result['class']} (polarity: {result['polarity']})")
except Exception as e:
    print(f"  ❌ VaderAnalyzer failed: {e}")

# Test TextBlobAnalyzer
print("\n🧪 Testing TextBlobAnalyzer:")
try:
    from sentiment import TextBlobAnalyzer
    textblob = TextBlobAnalyzer()
    result = textblob.analyze("This is a great day!")
    print(f"  ✅ TextBlobAnalyzer working")
    print(f"     Result: {result['class']} (polarity: {result['polarity']})")
except Exception as e:
    print(f"  ❌ TextBlobAnalyzer failed: {e}")

# Test SentimentAnalyzer
print("\n🧪 Testing SentimentAnalyzer:")
try:
    from sentiment import SentimentAnalyzer
    analyzer = SentimentAnalyzer()
    result = analyzer.analyze("This is a great day!")
    print(f"  ✅ SentimentAnalyzer working")
    print(f"     Result: {result['class']} (model: {result.get('model_used', 'unknown')})")
    
    # Test ensemble
    ensemble = analyzer.analyze_with_all("This is a great day!")
    print(f"  ✅ Ensemble analysis working")
    print(f"     Consensus: {ensemble['class']}")
except Exception as e:
    print(f"  ❌ SentimentAnalyzer failed: {e}")

# Test utils
print("\n🧪 Testing sentiment_utils:")
try:
    from sentiment import sentiment_utils
    keywords = sentiment_utils.get_keywords("This is a great day with wonderful weather!", top_n=3)
    print(f"  ✅ sentiment_utils working")
    print(f"     Keywords: {keywords}")
except Exception as e:
    print(f"  ❌ sentiment_utils failed: {e}")

print("\n" + "="*60)
print("VERIFICATION COMPLETE")
print("="*60)