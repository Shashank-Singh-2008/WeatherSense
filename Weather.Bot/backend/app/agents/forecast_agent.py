from typing import Optional
from app.schemas.location import LocationInfo
from app.schemas.forecast import ForecastResponse
from app.services.forecast_service import forecast_service
from app.core.logging import logger


class ForecastAgent:
    """Agent handling future weather predictions, hourly breakdowns, and rain probabilities."""

    async def execute(
        self,
        location: LocationInfo,
        days: int = 7,
        hours: int = 24
    ) -> Optional[ForecastResponse]:
        try:
            return await forecast_service.get_forecast(location, days=days, hours=hours)
        except Exception as exc:
            logger.error(f"ForecastAgent error: {exc}")
            return None


forecast_agent = ForecastAgent()
