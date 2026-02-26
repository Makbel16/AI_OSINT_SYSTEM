# Simple test for vader_analyzer.py
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent))

print("Testing vader_analyzer.py directly...")

try:
    from sentiment.vader_analyzer import VaderAnalyzer
    print("✅ Successfully imported VaderAnalyzer")
    
    # Try to create instance
    vader = VaderAnalyzer()
    print("✅ Successfully created VaderAnalyzer instance")
    
    # Try to analyze
    result = vader.analyze("This is a test")
    print(f"✅ Analysis result: {result}")
    
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()