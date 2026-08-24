from typing import Optional
from app.core.cache import cache_service
from app.core.logging import logger
from app.integrations.provider_factory import provider_factory
from app.schemas.location import LocationInfo
from app.schemas.weather import WeatherResponse


class WeatherService:
    """Service for fetching and caching live weather data."""

    def __init__(self):
        self.provider = provider_factory.get_weather_provider()

    async def get_current_weather(self, location: LocationInfo) -> Optional[WeatherResponse]:
        cache_key = f"weather:current:{round(location.latitude, 2)}:{round(location.longitude, 2)}"
        cached = await cache_service.get(cache_key)
        if cached:
            try:
                res = WeatherResponse(**cached)
                res.cached = True
                return res
            except Exception as e:
                logger.debug(f"Cache decode error: {e}")

        # Fetch live data
        data = await self.provider.get_current_weather(location)
        if data:
            await cache_service.set(cache_key, data.model_dump(), ttl=600)  # 10 min TTL
        return data


weather_service = WeatherService()
