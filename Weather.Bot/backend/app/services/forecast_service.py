from typing import Optional
from app.core.cache import cache_service
from app.core.logging import logger
from app.integrations.provider_factory import provider_factory
from app.schemas.location import LocationInfo
from app.schemas.forecast import ForecastResponse


class ForecastService:
    """Service for hourly and multi-day numerical weather predictions."""

    def __init__(self):
        self.provider = provider_factory.get_forecast_provider()

    async def get_forecast(
        self,
        location: LocationInfo,
        days: int = 7,
        hours: int = 24
    ) -> Optional[ForecastResponse]:
        cache_key = f"forecast:{round(location.latitude, 2)}:{round(location.longitude, 2)}:{days}:{hours}"
        cached = await cache_service.get(cache_key)
        if cached:
            try:
                res = ForecastResponse(**cached)
                res.cached = True
                return res
            except Exception as e:
                logger.debug(f"Forecast cache decode error: {e}")

        data = await self.provider.get_forecast(location, days=days, hours=hours)
        if data:
            await cache_service.set(cache_key, data.model_dump(), ttl=1800)  # 30 min TTL
        return data


forecast_service = ForecastService()
