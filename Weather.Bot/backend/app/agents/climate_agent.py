from typing import Optional
from app.schemas.location import LocationInfo
from app.schemas.climate import ClimateTrendResponse
from app.services.climate_service import climate_service
from app.core.logging import logger


class ClimateAgent:
    """Agent executing historical meteorological datasets and multi-year climate analysis."""

    async def execute(
        self,
        location: LocationInfo,
        period_years: int = 10,
        metric: str = "temperature"
    ) -> Optional[ClimateTrendResponse]:
        try:
            return await climate_service.get_climate_trend(
                location=location,
                period_years=period_years,
                metric=metric
            )
        except Exception as exc:
            logger.error(f"ClimateAgent error: {exc}")
            return None


climate_agent = ClimateAgent()
