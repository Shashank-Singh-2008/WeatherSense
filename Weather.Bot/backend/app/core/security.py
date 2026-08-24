import re
import html

def sanitize_input(text: str) -> str:
    """Sanitizes user input string against HTML injection and extreme lengths."""
    if not text:
        return ""
    # Strip dangerous HTML tags
    cleaned = html.escape(text.strip())
    # Limit length
    return cleaned[:1000]

def validate_coordinates(lat: float, lon: float) -> bool:
    """Validates latitude and longitude ranges."""
    return -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0
