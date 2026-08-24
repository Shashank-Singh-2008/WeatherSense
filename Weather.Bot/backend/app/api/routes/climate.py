from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.climate import ClimateTrendResponse
from app.schemas.location import LocationInfo
from app.services.climate_service import climate_service
from app.services.geocoding_service import geocoding_service
from app.core.config import settings

router = APIRouter()


@router.get("/climate/trend", response_model=ClimateTrendResponse)
async def get_climate_trend(
    city: Optional[str] = Query(default=None, description="City name"),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    period_years: int = Query(default=10, ge=3, le=30, description="Historical analysis period in years"),
    metric: str = Query(default="temperature", description="Metric to focus on (temperature | precipitation)")
):
    """Fetches multi-year statistical climate analysis, trends, and anomalies."""
    if lat is not None and lon is not None:
        loc = LocationInfo(name=city or "Custom Coordinates", latitude=lat, longitude=lon, country="India")
    elif city:
        loc = await geocoding_service.get_best_match(city)
        if not loc:
            raise HTTPException(status_code=404, detail=f"Location '{city}' could not be resolved.")
    else:
        loc = LocationInfo(
            name=settings.DEFAULT_LOCATION_NAME,
            latitude=settings.DEFAULT_LATITUDE,
            longitude=settings.DEFAULT_LONGITUDE,
            country="India",
            state="Uttar Pradesh"
        )

    climate_data = await climate_service.get_climate_trend(loc, period_years=period_years, metric=metric)
    if not climate_data:
        raise HTTPException(
            status_code=503,
            detail="Unable to perform historical climate trend analysis right now."
        )

    return climate_data
