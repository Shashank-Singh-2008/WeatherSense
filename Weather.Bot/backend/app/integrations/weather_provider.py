from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Optional
import httpx
from app.core.logging import logger
from app.core.config import settings
from app.schemas.location import LocationInfo
from app.schemas.weather import CurrentConditions, WeatherResponse, AirQualityInfo
from app.utils.validators import get_wmo_condition, get_aqi_category


class BaseWeatherProvider(ABC):
    """Abstract interface for meteorological data providers."""

    @abstractmethod
    async def get_current_weather(self, location: LocationInfo) -> Optional[WeatherResponse]:
        """Fetches current meteorological conditions."""
        pass


class OpenMeteoWeatherProvider(BaseWeatherProvider):
    """
    Open-Meteo Weather API Integration (WMO Standard, Global ECMWF/GFS Ensemble).
    Free, high-accuracy, zero API key required.
    """

    BASE_URL = "https://api.open-meteo.com/v1/forecast"
    AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

    async def get_current_weather(self, location: LocationInfo) -> Optional[WeatherResponse]:
        params = {
            "latitude": location.latitude,
            "longitude": location.longitude,
            "current": [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "weather_code",
                "cloud_cover",
                "surface_pressure",
                "wind_speed_10m",
                "wind_direction_10m",
                "wind_gusts_10m",
                "uv_index"
            ],
            "timezone": "auto"
        }

        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=12.0) as client:
                    resp = await client.get(self.BASE_URL, params=params)
                    if resp.status_code != 200:
                        logger.error(f"Open-Meteo returned status {resp.status_code}: {resp.text}")
                        continue
                    
                    data = resp.json()
                    current_data = data.get("current", {})
                    
                    # Fetch Air Quality concurrently/safely
                    aqi_info = None
                    try:
                        aq_params = {
                            "latitude": location.latitude,
                            "longitude": location.longitude,
                            "current": ["pm2_5", "pm10", "carbon_monoxide", "nitrogen_dioxide", "sulphur_dioxide", "ozone"]
                        }
                        aq_resp = await client.get(self.AIR_QUALITY_URL, params=aq_params, timeout=5.0)
                        if aq_resp.status_code == 200:
                            aq_data = aq_resp.json().get("current", {})
                            pm2_5 = aq_data.get("pm2_5", 25.3)
                            aqi_val, cat = get_aqi_category(pm2_5)
                            aqi_info = AirQualityInfo(
                                aqi=aqi_val,
                                pm2_5=pm2_5,
                                pm10=aq_data.get("pm10"),
                                co=aq_data.get("carbon_monoxide"),
                                no2=aq_data.get("nitrogen_dioxide"),
                                so2=aq_data.get("sulphur_dioxide"),
                                ozone=aq_data.get("ozone"),
                                category=cat
                            )
                    except Exception as aq_err:
                        logger.debug(f"Air quality fetch skipped: {aq_err}")

                    weather_code = current_data.get("weather_code", 0)
                    condition_text = get_wmo_condition(weather_code)

                    current_conditions = CurrentConditions(
                        temperature=round(current_data.get("temperature_2m", 0.0), 1),
                        feels_like=round(current_data.get("apparent_temperature", 0.0), 1),
                        humidity=int(current_data.get("relative_humidity_2m", 50)),
                        wind_speed=round(current_data.get("wind_speed_10m", 0.0), 1),
                        wind_direction=int(current_data.get("wind_direction_10m", 0)),
                        wind_gusts=round(current_data.get("wind_gusts_10m", 0.0), 1),
                        pressure=round(current_data.get("surface_pressure", 1013.25), 1),
                        uv_index=round(current_data.get("uv_index", 0.0), 1),
                        visibility=10.0,
                        cloud_cover=int(current_data.get("cloud_cover", 0)),
                        precipitation=round(current_data.get("precipitation", 0.0), 1),
                        condition=condition_text,
                        weather_code=weather_code,
                        is_day=bool(current_data.get("is_day", 1)),
                        observed_at=current_data.get("time") or datetime.now(timezone.utc).isoformat()
                    )

                    return WeatherResponse(
                        location=location,
                        current=current_conditions,
                        air_quality=aqi_info,
                        source="Open-Meteo Global Meteorological Ensemble (WMO / ECMWF)",
                        retrieved_at=datetime.now(timezone.utc).isoformat(),
                        cached=False
                    )

            except Exception as exc:
                logger.error(f"Failed to fetch live weather from Open-Meteo (attempt {attempt+1}): {exc}")

        return None


class OpenWeatherMapProvider(BaseWeatherProvider):
    """OpenWeatherMap Provider (used when OPENWEATHER_API_KEY is supplied)."""

    def __init__(self, api_key: str):
        self.api_key = api_key

    async def get_current_weather(self, location: LocationInfo) -> Optional[WeatherResponse]:
        if not self.api_key:
            return None
        url = "https://api.openweathermap.org/data/2.5/weather"
        params = {
            "lat": location.latitude,
            "lon": location.longitude,
            "appid": self.api_key,
            "units": "metric"
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(url, params=params)
                if resp.status_code != 200:
                    logger.error(f"OpenWeatherMap API error {resp.status_code}: {resp.text}")
                    return None
                data = resp.json()
                main = data.get("main", {})
                wind = data.get("wind", {})
                weather_desc = data.get("weather", [{}])[0].get("description", "Clear").title()
                
                conditions = CurrentConditions(
                    temperature=round(main.get("temp", 0.0), 1),
                    feels_like=round(main.get("feels_like", 0.0), 1),
                    humidity=int(main.get("humidity", 50)),
                    wind_speed=round(wind.get("speed", 0.0) * 3.6, 1),
                    wind_direction=int(wind.get("deg", 0)),
                    wind_gusts=round(wind.get("gust", 0.0) * 3.6, 1) if "gust" in wind else None,
                    pressure=round(main.get("pressure", 1013.25), 1),
                    uv_index=5.0,
                    visibility=round(data.get("visibility", 10000) / 1000, 1),
                    cloud_cover=int(data.get("clouds", {}).get("all", 0)),
                    precipitation=0.0,
                    condition=weather_desc,
                    weather_code=1,
                    is_day=True,
                    observed_at=datetime.fromtimestamp(data.get("dt", 0), timezone.utc).isoformat()
                )

                return WeatherResponse(
                    location=location,
                    current=conditions,
                    air_quality=None,
                    source="OpenWeatherMap API 3.0",
                    retrieved_at=datetime.now(timezone.utc).isoformat(),
                    cached=False
                )
        except Exception as exc:
            logger.error(f"OpenWeatherMap request failed: {exc}")
            return None
