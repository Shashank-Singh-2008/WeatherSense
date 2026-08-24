from typing import Optional
from app.schemas.location import LocationInfo
from app.schemas.weather import WeatherResponse
from app.services.weather_service import weather_service
from app.core.logging import logger


class WeatherAgent:
    """Agent handling real-time current weather observations."""

    async def execute(self, location: LocationInfo) -> Optional[WeatherResponse]:
        try:
            return await weather_service.get_current_weather(location)
        except Exception as exc:
            logger.error(f"WeatherAgent error: {exc}")
            return None


weather_agent = WeatherAgent()
