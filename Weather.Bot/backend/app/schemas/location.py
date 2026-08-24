from typing import Optional
from pydantic import BaseModel, Field


class LocationInfo(BaseModel):
    name: str = Field(..., description="City or region name")
    latitude: float = Field(..., description="Latitude coordinate")
    longitude: float = Field(..., description="Longitude coordinate")
    country: Optional[str] = Field(default=None, description="Country name")
    state: Optional[str] = Field(default=None, description="State or province name")
    country_code: Optional[str] = Field(default=None, description="2-letter ISO country code")
    timezone: Optional[str] = Field(default="UTC", description="Timezone name")
    elevation: Optional[float] = Field(default=None, description="Elevation in meters")


class GeocodeRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Place or city name to search")
    count: int = Field(default=5, ge=1, le=10, description="Max results to return")


class GeocodeResponse(BaseModel):
    results: list[LocationInfo] = Field(default_factory=list)
    query: str
