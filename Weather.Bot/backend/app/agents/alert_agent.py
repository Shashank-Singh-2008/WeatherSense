from typing import Optional
from app.schemas.location import LocationInfo
from app.schemas.alert import AlertsResponse
from app.schemas.weather import WeatherResponse
from app.schemas.forecast import ForecastResponse
from app.services.alert_service import alert_service
from app.core.logging import logger


class AlertAgent:
    """Agent monitoring severe weather warnings, disaster thresholds, and hazard advisories."""

    async def execute(
        self,
        location: LocationInfo,
        weather: Optional[WeatherResponse] = None,
        forecast: Optional[ForecastResponse] = None
    ) -> AlertsResponse:
        try:
            return await alert_service.get_alerts_for_location(
                location=location,
                weather=weather,
                forecast=forecast
            )
        except Exception as exc:
            logger.error(f"AlertAgent error: {exc}")
            # Safe default
            return AlertsResponse(
                location=location,
                active_alerts=[],
                has_severe_warnings=False,
                source="WeatherGPT Disaster Warning System",
                retrieved_at=""
            )


alert_agent = AlertAgent()
