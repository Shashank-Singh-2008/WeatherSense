from typing import Optional
from app.integrations.provider_factory import provider_factory
from app.schemas.location import LocationInfo
from app.schemas.alert import AlertsResponse
from app.schemas.weather import WeatherResponse
from app.schemas.forecast import ForecastResponse


class AlertService:
    """Service for disaster warning alerts and AI hazard advisories."""

    def __init__(self):
        self.provider = provider_factory.get_alert_provider()

    async def get_alerts_for_location(
        self,
        location: LocationInfo,
        weather: Optional[WeatherResponse] = None,
        forecast: Optional[ForecastResponse] = None
    ) -> AlertsResponse:
        return await self.provider.get_alerts(location, weather=weather, forecast=forecast)


alert_service = AlertService()
