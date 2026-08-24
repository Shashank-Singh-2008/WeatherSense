from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, Field
from app.schemas.location import LocationInfo


class AlertSeverity(str, Enum):
    NORMAL = "NORMAL"
    ADVISORY = "ADVISORY"
    WATCH = "WATCH"
    WARNING = "WARNING"
    SEVERE = "SEVERE"


class AlertType(str, Enum):
    HEATWAVE = "HEATWAVE"
    COLDWAVE = "COLDWAVE"
    HEAVY_RAINFALL = "HEAVY_RAINFALL"
    THUNDERSTORM = "THUNDERSTORM"
    CYCLONE = "CYCLONE"
    HIGH_WIND = "HIGH_WIND"
    FLOOD_RISK = "FLOOD_RISK"
    AIR_POLLUTION = "AIR_POLLUTION"
    GENERAL = "GENERAL"


class WeatherAlert(BaseModel):
    id: str = Field(..., description="Unique alert ID")
    event: str = Field(..., description="Alert event name (e.g. Severe Heatwave Warning)")
    alert_type: AlertType = Field(default=AlertType.GENERAL)
    severity: AlertSeverity = Field(..., description="NORMAL | ADVISORY | WATCH | WARNING | SEVERE")
    is_official: bool = Field(default=False, description="True for official met agency alerts; False for AI generated advisories")
    source: str = Field(..., description="Issuing authority (e.g. IMD, WMO, or AI Meteorological Engine)")
    headline: str = Field(..., description="Short alert headline")
    description: str = Field(..., description="Detailed meteorological alert description")
    instruction: Optional[str] = Field(default=None, description="Public safety / protective actions")
    start_time: Optional[str] = Field(default=None, description="Valid start ISO timestamp")
    end_time: Optional[str] = Field(default=None, description="Valid end ISO timestamp")
    affected_area: Optional[str] = Field(default=None, description="Region or city covered")


class AlertsResponse(BaseModel):
    location: LocationInfo
    active_alerts: List[WeatherAlert] = Field(default_factory=list)
    has_severe_warnings: bool = Field(default=False)
    source: str
    retrieved_at: str
