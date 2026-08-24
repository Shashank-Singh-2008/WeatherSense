from app.core.config import settings
from app.core.logging import logger
from app.integrations.weather_provider import (
    BaseWeatherProvider,
    OpenMeteoWeatherProvider,
    OpenWeatherMapProvider,
)
from app.integrations.forecast_provider import (
    BaseForecastProvider,
    OpenMeteoForecastProvider,
)
from app.integrations.alert_provider import (
    BaseAlertProvider,
    MeteorologicalAlertEngine,
)
from app.integrations.climate_provider import (
    OpenMeteoArchiveClimateProvider,
)


class ProviderFactory:
    """Factory for instantiating meteorological and disaster warning providers."""

    @staticmethod
    def get_weather_provider() -> BaseWeatherProvider:
        if settings.WEATHER_PROVIDER == "openweathermap" and settings.OPENWEATHER_API_KEY:
            logger.info("Using OpenWeatherMap Provider.")
            return OpenWeatherMapProvider(api_key=settings.OPENWEATHER_API_KEY)
        # Default: OpenMeteo (WMO Standard, No Key Needed)
        return OpenMeteoWeatherProvider()

    @staticmethod
    def get_forecast_provider() -> BaseForecastProvider:
        return OpenMeteoForecastProvider()

    @staticmethod
    def get_alert_provider() -> BaseAlertProvider:
        return MeteorologicalAlertEngine()

    @staticmethod
    def get_climate_provider() -> OpenMeteoArchiveClimateProvider:
        return OpenMeteoArchiveClimateProvider()


provider_factory = ProviderFactory()
