"""
Meteorological code mapping and validation according to WMO (World Meteorological Organization) standards.
"""

WMO_CODE_MAP = {
    0: {"condition": "Clear Sky", "icon": "clear", "category": "clear"},
    1: {"condition": "Mainly Clear", "icon": "mostly_clear", "category": "clear"},
    2: {"condition": "Partly Cloudy", "icon": "partly_cloudy", "category": "clouds"},
    3: {"condition": "Overcast", "icon": "overcast", "category": "clouds"},
    45: {"condition": "Fog", "icon": "fog", "category": "fog"},
    48: {"condition": "Depositing Rime Fog", "icon": "fog", "category": "fog"},
    51: {"condition": "Light Drizzle", "icon": "drizzle", "category": "rain"},
    53: {"condition": "Moderate Drizzle", "icon": "drizzle", "category": "rain"},
    55: {"condition": "Dense Drizzle", "icon": "drizzle", "category": "rain"},
    56: {"condition": "Light Freezing Drizzle", "icon": "freezing_rain", "category": "snow"},
    57: {"condition": "Dense Freezing Drizzle", "icon": "freezing_rain", "category": "snow"},
    61: {"condition": "Slight Rain", "icon": "rain", "category": "rain"},
    62: {"condition": "Moderate Rain", "icon": "rain", "category": "rain"},
    63: {"condition": "Moderate Rain", "icon": "rain", "category": "rain"},
    65: {"condition": "Heavy Rain", "icon": "heavy_rain", "category": "rain"},
    66: {"condition": "Light Freezing Rain", "icon": "freezing_rain", "category": "snow"},
    67: {"condition": "Heavy Freezing Rain", "icon": "freezing_rain", "category": "snow"},
    71: {"condition": "Slight Snow Fall", "icon": "snow", "category": "snow"},
    73: {"condition": "Moderate Snow Fall", "icon": "snow", "category": "snow"},
    75: {"condition": "Heavy Snow Fall", "icon": "snow", "category": "snow"},
    77: {"condition": "Snow Grains", "icon": "snow", "category": "snow"},
    80: {"condition": "Slight Rain Showers", "icon": "showers", "category": "rain"},
    81: {"condition": "Moderate Rain Showers", "icon": "showers", "category": "rain"},
    82: {"condition": "Violent Rain Showers", "icon": "heavy_showers", "category": "rain"},
    85: {"condition": "Slight Snow Showers", "icon": "snow", "category": "snow"},
    86: {"condition": "Heavy Snow Showers", "icon": "snow", "category": "snow"},
    95: {"condition": "Thunderstorm", "icon": "thunderstorm", "category": "thunderstorm"},
    96: {"condition": "Thunderstorm with Slight Hail", "icon": "hail", "category": "thunderstorm"},
    99: {"condition": "Thunderstorm with Heavy Hail", "icon": "hail", "category": "thunderstorm"},
}


def get_wmo_condition(code: int) -> str:
    """Returns human-readable weather condition for WMO weather code."""
    return WMO_CODE_MAP.get(code, {}).get("condition", "Variable Weather")


def get_aqi_category(pm2_5: float) -> tuple[int, str]:
    """Calculates approximate AQI and category from PM2.5 (ug/m3) using Indian CPCB/US EPA index."""
    if pm2_5 is None:
        return 50, "Good"
    if pm2_5 <= 30:
        return int(pm2_5 * (50 / 30)), "Good"
    elif pm2_5 <= 60:
        return int(50 + (pm2_5 - 30) * (50 / 30)), "Satisfactory"
    elif pm2_5 <= 90:
        return int(100 + (pm2_5 - 60) * (100 / 30)), "Moderate"
    elif pm2_5 <= 120:
        return int(200 + (pm2_5 - 90) * (100 / 30)), "Poor"
    elif pm2_5 <= 250:
        return int(300 + (pm2_5 - 120) * (100 / 130)), "Very Poor"
    else:
        return int(min(500, 400 + (pm2_5 - 250))), "Severe"
