import re
from typing import Literal

LanguageType = Literal["en", "hi", "hinglish"]

HINGLISH_KEYWORDS = {
    "kaisa", "kaisi", "kaise", "hoga", "hogi", "honge", "baarish", "barish", "mausam",
    "garmi", "sardi", "thand", "paani", "badal", "hawa", "aaj", "kal", "parso", "parson",
    "kya", "kyu", "kyun", "batao", "batayein", "bataiye", "fasal", "kheti", "sinchai",
    "kisan", "dhoop", "chhati", "dikhaye", "kitna", "kitni", "chal", "raha", "rahi"
}


class LanguageService:
    """Detects and formats natural language for Indian & global contexts."""

    def detect_language(self, text: str) -> LanguageType:
        if not text:
            return "en"

        # Check for Devanagari script (Unicode range U+0900 to U+097F)
        if re.search(r'[\u0900-\u097F]', text):
            return "hi"

        # Check for Hinglish words
        words = re.findall(r'\b[a-zA-Z]+\b', text.lower())
        hinglish_count = sum(1 for w in words if w in HINGLISH_KEYWORDS)
        
        if hinglish_count >= 1:
            return "hinglish"

        return "en"


language_service = LanguageService()
