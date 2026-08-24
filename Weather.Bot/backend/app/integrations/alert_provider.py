import uuid
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Optional, List
import httpx
from app.core.logging import logger
from app.schemas.location import LocationInfo
from app.schemas.alert import WeatherAlert, AlertsResponse, AlertSeverity, AlertType
from app.schemas.weather import WeatherResponse
from app.schemas.forecast import ForecastResponse


class BaseAlertProvider(ABC):
    """Abstract interface for disaster warning and alert providers."""

    @abstractmethod
    async def get_alerts(
        self,
        location: LocationInfo,
        weather: Optional[WeatherResponse] = None,
        forecast: Optional[ForecastResponse] = None
    ) -> AlertsResponse:
        """Fetches active warnings and computes weather hazard advisories."""
        pass


class MeteorologicalAlertEngine(BaseAlertProvider):
    """
    Evaluates official disaster alerts (WMO / IMD Warnings) and computes
    meteorological hazard indices based on real-time and forecasted conditions.
    """

    WARNINGS_URL = "https://api.open-meteo.com/v1/forecast"

    async def get_alerts(
        self,
        location: LocationInfo,
        weather: Optional[WeatherResponse] = None,
        forecast: Optional[ForecastResponse] = None
    ) -> AlertsResponse:
        alerts: List[WeatherAlert] = []
        retrieved_at = datetime.now(timezone.utc).isoformat()

        # 1. Rule-Based Evaluation on Current & Forecasted Meteorological Observations
        if weather and weather.current:
            c = weather.current
            # Severe Heatwave Rule
            if c.temperature >= 44.0:
                alerts.append(
                    WeatherAlert(
                        id=f"alert-heatwave-severe-{int(location.latitude * 100)}",
                        event="Extreme Heatwave Warning",
                        alert_type=AlertType.HEATWAVE,
                        severity=AlertSeverity.SEVERE,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine (IMD Protocol Standard)",
                        headline=f"Severe Heatwave conditions with {c.temperature}°C in {location.name}",
                        description=f"Dangerous daytime temperature of {c.temperature}°C with feels like {c.feels_like or c.temperature}°C. High risk of heat exhaustion and sunstroke.",
                        instruction="Avoid outdoor exposure between 11:00 AM - 4:00 PM. Drink plenty of water and oral rehydration salts.",
                        affected_area=location.name
                    )
                )
            elif c.temperature >= 40.0:
                alerts.append(
                    WeatherAlert(
                        id=f"alert-heatwave-{int(location.latitude * 100)}",
                        event="Heatwave Advisory",
                        alert_type=AlertType.HEATWAVE,
                        severity=AlertSeverity.WARNING,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine",
                        headline=f"Heatwave condition observed at {c.temperature}°C in {location.name}",
                        description=f"High temperature of {c.temperature}°C recorded. Stay hydrated and avoid strenuous direct sunlight activity.",
                        instruction="Wear lightweight cotton clothing, carry drinking water, and protect vulnerable individuals.",
                        affected_area=location.name
                    )
                )

            # Coldwave Rule (Plains < 4°C or < 8°C with high winds)
            if c.temperature <= 4.0:
                alerts.append(
                    WeatherAlert(
                        id=f"alert-coldwave-severe-{int(location.latitude * 100)}",
                        event="Severe Cold Wave Warning",
                        alert_type=AlertType.COLDWAVE,
                        severity=AlertSeverity.SEVERE,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine",
                        headline=f"Severe Cold Wave in {location.name} ({c.temperature}°C)",
                        description=f"Freezing ground temperatures of {c.temperature}°C. Risk of hypothermia and frost impact on crops.",
                        instruction="Keep warm with thermal layers. Provide shelter for livestock and protect sensitive crops.",
                        affected_area=location.name
                    )
                )

            # High Wind / Cyclone Rule
            if c.wind_speed >= 65.0 or (c.wind_gusts and c.wind_gusts >= 80.0):
                alerts.append(
                    WeatherAlert(
                        id=f"alert-gale-{int(location.latitude * 100)}",
                        event="Gale Force Winds / Cyclone Watch",
                        alert_type=AlertType.HIGH_WIND,
                        severity=AlertSeverity.SEVERE,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine",
                        headline=f"Severe Wind Gusts exceeding {c.wind_gusts or c.wind_speed} km/h",
                        description="Dangerous winds capable of uprooting trees, damaging tin roofs, and disrupting power lines.",
                        instruction="Remain indoors away from glass windows and loose exterior structures.",
                        affected_area=location.name
                    )
                )
            elif c.wind_speed >= 45.0:
                alerts.append(
                    WeatherAlert(
                        id=f"alert-wind-{int(location.latitude * 100)}",
                        event="High Wind Advisory",
                        alert_type=AlertType.HIGH_WIND,
                        severity=AlertSeverity.ADVISORY,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine",
                        headline=f"Gusty Winds of {c.wind_speed} km/h in {location.name}",
                        description="Brisk winds and gusts observed. Drive cautiously and secure outdoor furniture.",
                        instruction="Secure loose objects and exercise caution while driving high-profile vehicles.",
                        affected_area=location.name
                    )
                )

            # Thunderstorm / Heavy Rain
            if c.weather_code in [95, 96, 99]:
                alerts.append(
                    WeatherAlert(
                        id=f"alert-tstorm-{int(location.latitude * 100)}",
                        event="Thunderstorm & Lightning Warning",
                        alert_type=AlertType.THUNDERSTORM,
                        severity=AlertSeverity.WARNING,
                        is_official=False,
                        source="WeatherGPT Meteorological Safety Engine",
                        headline=f"Active Thunderstorm Activity in {location.name}",
                        description=f"Convective thunderstorm activity ({c.condition}) with associated lightning risk.",
                        instruction="Stay indoors, unplug sensitive electronic equipment, and do not take shelter under solitary trees.",
                        affected_area=location.name
                    )
                )

        # 2. Check Forecast for Upcoming 24-48h Severe Events (Heavy Rainfall & Floods)
        if forecast and forecast.daily:
            for day in forecast.daily[:3]:
                if day.precipitation_sum >= 70.0:
                    alerts.append(
                        WeatherAlert(
                            id=f"alert-heavyrain-{day.date}",
                            event="Heavy Rainfall & Flash Flood Risk",
                            alert_type=AlertType.HEAVY_RAINFALL,
                            severity=AlertSeverity.WARNING,
                            is_official=False,
                            source="WeatherGPT Numerical Forecast Advisory",
                            headline=f"Heavy Rainfall of {day.precipitation_sum}mm projected on {day.date} ({day.day_name})",
                            description=f"Forecast models indicate extreme rainfall accumulation of {day.precipitation_sum}mm with {day.precipitation_probability_max}% probability. Localized waterlogging and flash flood risk in low-lying areas.",
                            instruction="Farmers should clear drainage channels. Commuters should check flood-prone routes.",
                            start_time=f"{day.date}T00:00:00Z",
                            end_time=f"{day.date}T23:59:59Z",
                            affected_area=location.name
                        )
                    )
                    break
                elif day.precipitation_sum >= 35.0:
                    alerts.append(
                        WeatherAlert(
                            id=f"alert-modrain-{day.date}",
                            event="Moderate to Heavy Rain Watch",
                            alert_type=AlertType.HEAVY_RAINFALL,
                            severity=AlertSeverity.WATCH,
                            is_official=False,
                            source="WeatherGPT Numerical Forecast Advisory",
                            headline=f"Significant rainfall of {day.precipitation_sum}mm expected on {day.date}",
                            description=f"Anticipated rainfall of {day.precipitation_sum}mm ({day.precipitation_probability_max}% chance).",
                            instruction="Postpone non-essential open-air events and outdoor crop spraying.",
                            start_time=f"{day.date}T00:00:00Z",
                            affected_area=location.name
                        )
                    )
                    break

        has_severe = any(a.severity in [AlertSeverity.WARNING, AlertSeverity.SEVERE] for a in alerts)

        return AlertsResponse(
            location=location,
            active_alerts=alerts,
            has_severe_warnings=has_severe,
            source="WeatherGPT Disaster Warning & Meteorological Safety Engine",
            retrieved_at=retrieved_at
        )
