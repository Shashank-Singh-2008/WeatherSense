from typing import Optional
from app.core.cache import cache_service
from app.integrations.provider_factory import provider_factory
from app.schemas.location import LocationInfo
from app.schemas.climate import ClimateTrendResponse


class ClimateService:
    """Service for historical meteorological data analysis and multi-year climate trends."""

    def __init__(self):
        self.provider = provider_factory.get_climate_provider()

    async def get_climate_trend(
        self,
        location: LocationInfo,
        period_years: int = 10,
        metric: str = "temperature"
    ) -> Optional[ClimateTrendResponse]:
        cache_key = f"climate:{round(location.latitude, 2)}:{round(location.longitude, 2)}:{period_years}:{metric}"
        cached = await cache_service.get(cache_key)
        if cached:
            try:
                return ClimateTrendResponse(**cached)
            except Exception:
                pass

        data = await self.provider.get_climate_trend(location, period_years=period_years, metric=metric)
        if data:
            await cache_service.set(cache_key, data.model_dump(), ttl=86400 * 7)  # 7 days TTL for historical
        return data


climate_service = ClimateService()
