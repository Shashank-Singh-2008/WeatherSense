import re
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple


def get_current_utc() -> datetime:
    return datetime.now(timezone.utc)


def parse_relative_date_query(query: str) -> Tuple[Optional[str], Optional[int]]:
    """
    Parses relative date expressions in English, Hindi, and Hinglish.
    Returns: (target_date_iso_str, day_offset)
    day_offset: 0 for today, 1 for tomorrow, 2 for day after, -1 for yesterday, etc.
    """
    q = query.lower()
    today = datetime.now().date()
    
    # Check for "day after tomorrow" or "parson" / "परसों"
    if any(k in q for k in ["day after tomorrow", "parson", "parso", "parson", "परसों", "परसो"]):
        target = today + timedelta(days=2)
        return target.isoformat(), 2
        
    # Check for "tomorrow" or "kal" / "कल"
    if any(k in q for k in ["tomorrow", "kal", "कल"]):
        if any(past in q for past in ["tha", "gaya", "kaisa tha", "yesterday", "बीता"]):
            target = today - timedelta(days=1)
            return target.isoformat(), -1
        target = today + timedelta(days=1)
        return target.isoformat(), 1
        
    # Check for "yesterday" or "beeta kal" / "बीता कल"
    if any(k in q for k in ["yesterday", "beeta kal", "beete kal", "gaya kal"]):
        target = today - timedelta(days=1)
        return target.isoformat(), -1

    # Check for "today" / "aaj" / "आज" / "right now" / "abhi"
    if any(k in q for k in ["today", "aaj", "आज", "abhi", "now", "current"]):
        return today.isoformat(), 0
        
    # Check for "in X days" / "X din baad"
    match_days = re.search(r'(\d+)\s*(?:days?|din)\s*(?:later|after|baad)', q)
    if match_days:
        days = int(match_days.group(1))
        target = today + timedelta(days=min(days, 14))
        return target.isoformat(), days

    # Check for weekday mentions (e.g. "on Sunday", "Monday ko")
    weekdays = {
        "monday": 0, "somwar": 0, "सोमवार": 0,
        "tuesday": 1, "mangalwar": 1, "मंगलवार": 1,
        "wednesday": 2, "budhwar": 2, "बुधवार": 2,
        "thursday": 3, "guruwar": 3, "brihaspatiwar": 3, "गुरुवार": 3,
        "friday": 4, "shukrawar": 4, "शुक्रवार": 4,
        "saturday": 5, "shaniwar": 5, "शनिवार": 5,
        "sunday": 6, "raviwar": 6, "रविवार": 6
    }
    for name, target_weekday in weekdays.items():
        if name in q:
            current_weekday = today.weekday()
            days_ahead = target_weekday - current_weekday
            if days_ahead <= 0:
                days_ahead += 7
            target = today + timedelta(days=days_ahead)
            return target.isoformat(), days_ahead

    return None, None
