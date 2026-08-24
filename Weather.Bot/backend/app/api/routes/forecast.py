from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.forecast import ForecastResponse
from app.schemas.location import LocationInfo
from app.services.forecast_service import forecast_service
from app.services.geocoding_service import geocoding_service
from app.core.config import settings

router = APIRouter()


@router.get("/weather/forecast", response_model=ForecastResponse)
async def get_forecast(
    city: Optional[str] = Query(default=None, description="City name"),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    days: int = Query(default=7, ge=1, le=14),
    hours: int = Query(default=24, ge=1, le=48)
):
    """Fetches hourly and daily numerical weather forecasts."""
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

    forecast = await forecast_service.get_forecast(loc, days=days, hours=hours)
    if not forecast:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve forecast data from numerical weather model right now."
        )

    return forecast
