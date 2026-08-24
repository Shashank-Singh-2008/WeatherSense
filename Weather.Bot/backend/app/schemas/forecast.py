from typing import Optional, List
from pydantic import BaseModel, Field
from app.schemas.location import LocationInfo


class HourlyForecastPoint(BaseModel):
    time: str = Field(..., description="ISO timestamp for the hour")
    temperature: float = Field(..., description="Temperature in Celsius")
    feels_like: Optional[float] = Field(default=None, description="Apparent temperature in Celsius")
    precipitation_probability: int = Field(..., description="Probability of precipitation (%)")
    precipitation: float = Field(default=0.0, description="Precipitation amount (mm)")
    humidity: int = Field(..., description="Humidity percentage")
    wind_speed: float = Field(..., description="Wind speed in km/h")
    condition: str = Field(..., description="Weather description")
    weather_code: int = Field(..., description="WMO weather code")
    uv_index: Optional[float] = Field(default=None, description="UV Index")


class DailyForecastPoint(BaseModel):
    date: str = Field(..., description="Date (YYYY-MM-DD)")
    day_name: Optional[str] = Field(default="", description="Day name (e.g., Monday)")
    temperature_max: float = Field(..., description="Maximum temperature in Celsius")
    temperature_min: float = Field(..., description="Minimum temperature in Celsius")
    precipitation_probability_max: int = Field(..., description="Max precipitation probability (%)")
    precipitation_sum: float = Field(default=0.0, description="Total daily precipitation (mm)")
    condition: str = Field(..., description="Dominant weather condition")
    weather_code: int = Field(..., description="WMO weather code")
    uv_index_max: Optional[float] = Field(default=None, description="Max UV Index")
    wind_speed_max: Optional[float] = Field(default=None, description="Max wind speed (km/h)")
    sunrise: Optional[str] = Field(default=None, description="Sunrise ISO timestamp")
    sunset: Optional[str] = Field(default=None, description="Sunset ISO timestamp")


class ForecastResponse(BaseModel):
    location: LocationInfo
    hourly: List[HourlyForecastPoint] = Field(default_factory=list)
    daily: List[DailyForecastPoint] = Field(default_factory=list)
    source: str = Field(..., description="Meteorological provider source")
    retrieved_at: str = Field(..., description="ISO timestamp of fetch")
    cached: bool = Field(default=False)
