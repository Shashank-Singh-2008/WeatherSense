from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Optional, List
import httpx
from app.core.logging import logger
from app.schemas.location import LocationInfo
from app.schemas.forecast import ForecastResponse, HourlyForecastPoint, DailyForecastPoint
from app.utils.validators import get_wmo_condition


class BaseForecastProvider(ABC):
    """Abstract interface for forecast providers."""

    @abstractmethod
    async def get_forecast(
        self,
        location: LocationInfo,
        days: int = 7,
        hours: int = 24
    ) -> Optional[ForecastResponse]:
        """Fetches hourly and daily forecasts."""
        pass


class OpenMeteoForecastProvider(BaseForecastProvider):
    """
    Open-Meteo High-Resolution Numerical Forecast Model Integration.
    Free, global coverage, ensemble-based.
    """

    BASE_URL = "https://api.open-meteo.com/v1/forecast"

    async def get_forecast(
        self,
        location: LocationInfo,
        days: int = 7,
        hours: int = 24
    ) -> Optional[ForecastResponse]:
        params = {
            "latitude": location.latitude,
            "longitude": location.longitude,
            "hourly": [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "precipitation_probability",
                "precipitation",
                "weather_code",
                "wind_speed_10m",
                "uv_index"
            ],
            "daily": [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "precipitation_sum",
                "precipitation_probability_max",
                "wind_speed_10m_max",
                "uv_index_max",
                "sunrise",
                "sunset"
            ],
            "forecast_days": min(max(days, 1), 14),
            "timezone": "auto"
        }

        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.get(self.BASE_URL, params=params)
                    if resp.status_code != 200:
                        logger.error(f"Open-Meteo forecast error {resp.status_code}: {resp.text}")
                        continue

                    data = resp.json()
                    hourly_raw = data.get("hourly", {})
                    daily_raw = data.get("daily", {})

                    # Parse Hourly Points (up to `hours`)
                    hourly_points: List[HourlyForecastPoint] = []
                    times = hourly_raw.get("time", [])
                    temps = hourly_raw.get("temperature_2m", [])
                    feels = hourly_raw.get("apparent_temperature", [])
                    precip_probs = hourly_raw.get("precipitation_probability", [])
                    precips = hourly_raw.get("precipitation", [])
                    codes = hourly_raw.get("weather_code", [])
                    humidities = hourly_raw.get("relative_humidity_2m", [])
                    winds = hourly_raw.get("wind_speed_10m", [])
                    uvs = hourly_raw.get("uv_index", [])

                    for i in range(min(len(times), hours)):
                        code = codes[i] if i < len(codes) else 0
                        hourly_points.append(
                            HourlyForecastPoint(
                                time=times[i],
                                temperature=round(temps[i], 1) if i < len(temps) and temps[i] is not None else 0.0,
                                feels_like=round(feels[i], 1) if i < len(feels) and feels[i] is not None else None,
                                precipitation_probability=int(precip_probs[i]) if i < len(precip_probs) and precip_probs[i] is not None else 0,
                                precipitation=round(precips[i], 1) if i < len(precips) and precips[i] is not None else 0.0,
                                humidity=int(humidities[i]) if i < len(humidities) and humidities[i] is not None else 50,
                                wind_speed=round(winds[i], 1) if i < len(winds) and winds[i] is not None else 0.0,
                                condition=get_wmo_condition(code),
                                weather_code=code,
                                uv_index=round(uvs[i], 1) if i < len(uvs) and uvs[i] is not None else None
                            )
                        )

                    # Parse Daily Points
                    daily_points: List[DailyForecastPoint] = []
                    d_times = daily_raw.get("time", [])
                    d_max_temps = daily_raw.get("temperature_2m_max", [])
                    d_min_temps = daily_raw.get("temperature_2m_min", [])
                    d_precip_sums = daily_raw.get("precipitation_sum", [])
                    d_precip_probs = daily_raw.get("precipitation_probability_max", [])
                    d_codes = daily_raw.get("weather_code", [])
                    d_winds = daily_raw.get("wind_speed_10m_max", [])
                    d_uvs = daily_raw.get("uv_index_max", [])
                    d_sunrises = daily_raw.get("sunrise", [])
                    d_sunsets = daily_raw.get("sunset", [])

                    for j in range(min(len(d_times), days)):
                        date_str = d_times[j]
                        try:
                            day_name = datetime.fromisoformat(date_str).strftime("%A")
                        except Exception:
                            day_name = ""
                        code = d_codes[j] if j < len(d_codes) else 0

                        daily_points.append(
                            DailyForecastPoint(
                                date=date_str,
                                day_name=day_name,
                                temperature_max=round(d_max_temps[j], 1) if j < len(d_max_temps) and d_max_temps[j] is not None else 0.0,
                                temperature_min=round(d_min_temps[j], 1) if j < len(d_min_temps) and d_min_temps[j] is not None else 0.0,
                                precipitation_probability_max=int(d_precip_probs[j]) if j < len(d_precip_probs) and d_precip_probs[j] is not None else 0,
                                precipitation_sum=round(d_precip_sums[j], 1) if j < len(d_precip_sums) and d_precip_sums[j] is not None else 0.0,
                                condition=get_wmo_condition(code),
                                weather_code=code,
                                uv_index_max=round(d_uvs[j], 1) if j < len(d_uvs) and d_uvs[j] is not None else None,
                                wind_speed_max=round(d_winds[j], 1) if j < len(d_winds) and d_winds[j] is not None else None,
                                sunrise=d_sunrises[j] if j < len(d_sunrises) else None,
                                sunset=d_sunsets[j] if j < len(d_sunsets) else None
                            )
                        )

                    return ForecastResponse(
                        location=location,
                        hourly=hourly_points,
                        daily=daily_points,
                        source="Open-Meteo High-Resolution Forecast Engine (ECMWF IFS / GFS)",
                        retrieved_at=datetime.now(timezone.utc).isoformat(),
                        cached=False
                    )

            except Exception as exc:
                logger.error(f"Failed to fetch forecast from Open-Meteo (attempt {attempt+1}): {exc}")

        return None
