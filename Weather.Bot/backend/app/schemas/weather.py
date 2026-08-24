from typing import Optional
from pydantic import BaseModel, Field
from app.schemas.location import LocationInfo


class CurrentConditions(BaseModel):
    temperature: float = Field(..., description="Temperature in Celsius")
    feels_like: Optional[float] = Field(default=None, description="Apparent temperature in Celsius")
    humidity: int = Field(..., description="Relative humidity percentage (0-100)")
    wind_speed: float = Field(..., description="Wind speed in km/h")
    wind_direction: Optional[int] = Field(default=None, description="Wind direction in degrees")
    wind_gusts: Optional[float] = Field(default=None, description="Wind gusts in km/h")
    pressure: Optional[float] = Field(default=None, description="Surface pressure in hPa")
    uv_index: Optional[float] = Field(default=None, description="UV index value")
    visibility: Optional[float] = Field(default=None, description="Visibility in km")
    cloud_cover: Optional[int] = Field(default=None, description="Cloud cover percentage")
    precipitation: Optional[float] = Field(default=0.0, description="Precipitation in mm")
    condition: str = Field(..., description="Human readable condition (e.g. Clear, Heavy Rain)")
    weather_code: int = Field(..., description="WMO weather code")
    is_day: Optional[bool] = Field(default=True, description="Whether it is day or night")
    observed_at: Optional[str] = Field(default=None, description="ISO timestamp of observation")


class AirQualityInfo(BaseModel):
    aqi: Optional[int] = Field(default=None, description="Air Quality Index")
    pm2_5: Optional[float] = Field(default=None, description="PM2.5 concentration µg/m³")
    pm10: Optional[float] = Field(default=None, description="PM10 concentration µg/m³")
    co: Optional[float] = Field(default=None, description="Carbon monoxide µg/m³")
    no2: Optional[float] = Field(default=None, description="Nitrogen dioxide µg/m³")
    so2: Optional[float] = Field(default=None, description="Sulphur dioxide µg/m³")
    ozone: Optional[float] = Field(default=None, description="Ozone µg/m³")
    category: Optional[str] = Field(default="Moderate", description="Air quality category")


class WeatherResponse(BaseModel):
    location: LocationInfo
    current: CurrentConditions
    air_quality: Optional[AirQualityInfo] = None
    source: str = Field(..., description="Meteorological provider source (e.g., Open-Meteo WMO / IMD)")
    retrieved_at: str = Field(..., description="ISO timestamp when data was fetched")
    cached: bool = Field(default=False, description="Whether result came from cache")
