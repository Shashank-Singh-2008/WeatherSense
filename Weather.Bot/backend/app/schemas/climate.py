from typing import Optional, List, Dict
from pydantic import BaseModel, Field
from app.schemas.location import LocationInfo


class YearlyStat(BaseModel):
    year: int
    mean_temp_max: float
    mean_temp_min: float
    mean_temperature: float
    total_precipitation: float
    anomaly_temp: Optional[float] = None
    anomaly_precip: Optional[float] = None


class MonthlyStat(BaseModel):
    month: int
    month_name: str
    mean_temperature: float
    total_precipitation: float


class ClimateTrendResponse(BaseModel):
    location: LocationInfo
    start_year: int
    end_year: int
    period_years: int
    metric: str
    temperature_trend_per_decade: float = Field(..., description="Estimated temperature rate of change °C/decade")
    precipitation_trend_per_decade: float = Field(..., description="Estimated precipitation rate of change mm/decade")
    historical_avg_temperature: float
    historical_avg_precipitation_yearly: float
    trend_summary: str
    yearly_data: List[YearlyStat] = Field(default_factory=list)
    monthly_climatology: List[MonthlyStat] = Field(default_factory=list)
    source: str
    analyzed_at: str
