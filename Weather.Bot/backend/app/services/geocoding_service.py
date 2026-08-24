from typing import Optional, List
import httpx
from app.core.logging import logger
from app.core.cache import cache_service
from app.schemas.location import LocationInfo, GeocodeResponse

# Fast fallback dictionary of prominent Indian & Global cities for zero-latency lookups
POPULAR_LOCATIONS = {
    "lucknow": {"name": "Lucknow", "latitude": 26.8467, "longitude": 80.9462, "country": "India", "state": "Uttar Pradesh"},
    "delhi": {"name": "Delhi", "latitude": 28.6139, "longitude": 77.2090, "country": "India", "state": "Delhi"},
    "new delhi": {"name": "New Delhi", "latitude": 28.6139, "longitude": 77.2090, "country": "India", "state": "Delhi"},
    "mumbai": {"name": "Mumbai", "latitude": 19.0760, "longitude": 72.8777, "country": "India", "state": "Maharashtra"},
    "bombay": {"name": "Mumbai", "latitude": 19.0760, "longitude": 72.8777, "country": "India", "state": "Maharashtra"},
    "kanpur": {"name": "Kanpur", "latitude": 26.4499, "longitude": 80.3319, "country": "India", "state": "Uttar Pradesh"},
    "bengaluru": {"name": "Bengaluru", "latitude": 12.9716, "longitude": 77.5946, "country": "India", "state": "Karnataka"},
    "bangalore": {"name": "Bengaluru", "latitude": 12.9716, "longitude": 77.5946, "country": "India", "state": "Karnataka"},
    "varanasi": {"name": "Varanasi", "latitude": 25.3176, "longitude": 82.9739, "country": "India", "state": "Uttar Pradesh"},
    "kolkata": {"name": "Kolkata", "latitude": 22.5726, "longitude": 88.3639, "country": "India", "state": "West Bengal"},
    "chennai": {"name": "Chennai", "latitude": 13.0827, "longitude": 80.2707, "country": "India", "state": "Tamil Nadu"},
    "hyderabad": {"name": "Hyderabad", "latitude": 17.3850, "longitude": 78.4867, "country": "India", "state": "Telangana"},
    "pune": {"name": "Pune", "latitude": 18.5204, "longitude": 73.8567, "country": "India", "state": "Maharashtra"},
    "jaipur": {"name": "Jaipur", "latitude": 26.9124, "longitude": 75.7873, "country": "India", "state": "Rajasthan"},
    "ahmedabad": {"name": "Ahmedabad", "latitude": 23.0225, "longitude": 72.5714, "country": "India", "state": "Gujarat"},
    "patna": {"name": "Patna", "latitude": 25.5941, "longitude": 85.1376, "country": "India", "state": "Bihar"},
    "chandigarh": {"name": "Chandigarh", "latitude": 30.7333, "longitude": 76.7794, "country": "India", "state": "Punjab"},
    "bhopal": {"name": "Bhopal", "latitude": 23.2599, "longitude": 77.4126, "country": "India", "state": "Madhya Pradesh"},
    "london": {"name": "London", "latitude": 51.5074, "longitude": -0.1278, "country": "United Kingdom", "state": "England"},
    "new york": {"name": "New York", "latitude": 40.7128, "longitude": -74.0060, "country": "United States", "state": "New York"},
    "tokyo": {"name": "Tokyo", "latitude": 35.6762, "longitude": 139.6503, "country": "Japan", "state": "Tokyo"},
    "dubai": {"name": "Dubai", "latitude": 25.2048, "longitude": 55.2708, "country": "United Arab Emirates", "state": "Dubai"},
}


class GeocodingService:
    """Service for resolving location names into coordinates."""

    GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search"

    async def search_location(self, query: str, count: int = 5) -> List[LocationInfo]:
        if not query or len(query.strip()) < 2:
            return []

        cleaned_query = query.strip()
        cache_key = f"geocode:search:{cleaned_query.lower()}:{count}"
        cached = await cache_service.get(cache_key)
        if cached:
            return [LocationInfo(**item) for item in cached]

        results: List[LocationInfo] = []

        # 1. Check local fast dictionary first
        clean_key = cleaned_query.lower()
        if clean_key in POPULAR_LOCATIONS:
            loc_data = POPULAR_LOCATIONS[clean_key]
            results.append(LocationInfo(**loc_data))

        # 2. Query Open-Meteo Geocoding API
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                params = {"name": cleaned_query, "count": count, "language": "en", "format": "json"}
                resp = await client.get(self.GEOCODING_API, params=params)
                if resp.status_code == 200:
                    api_data = resp.json().get("results", [])
                    for item in api_data:
                        loc = LocationInfo(
                            name=item.get("name", cleaned_query),
                            latitude=float(item.get("latitude")),
                            longitude=float(item.get("longitude")),
                            country=item.get("country"),
                            state=item.get("admin1"),
                            country_code=item.get("country_code"),
                            timezone=item.get("timezone", "UTC"),
                            elevation=item.get("elevation")
                        )
                        # Avoid duplicates
                        if not any(abs(r.latitude - loc.latitude) < 0.05 and abs(r.longitude - loc.longitude) < 0.05 for r in results):
                            results.append(loc)
        except Exception as exc:
            logger.warning(f"Remote geocoding API error for '{query}': {exc}")

        # If remote failed and not in dictionary, check partial match in local dictionary
        if not results:
            for k, v in POPULAR_LOCATIONS.items():
                if k in clean_key or clean_key in k:
                    results.append(LocationInfo(**v))
                    break

        if results:
            await cache_service.set(cache_key, [r.model_dump() for r in results], ttl=86400)

        return results

    async def get_best_match(self, query: str) -> Optional[LocationInfo]:
        results = await self.search_location(query, count=1)
        return results[0] if results else None


geocoding_service = GeocodingService()
