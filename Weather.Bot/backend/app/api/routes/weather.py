from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.weather import WeatherResponse
from app.schemas.location import LocationInfo
from app.services.weather_service import weather_service
from app.services.geocoding_service import geocoding_service
from app.core.config import settings

router = APIRouter()


@router.get("/weather/current", response_model=WeatherResponse)
async def get_current_weather(
    city: Optional[str] = Query(default=None, description="City name (e.g. Lucknow, Delhi)"),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0, description="Latitude"),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0, description="Longitude")
):
    """Fetches real-time current weather conditions."""
    if lat is not None and lon is not None:
        loc = LocationInfo(name=city or "Custom Coordinates", latitude=lat, longitude=lon, country="India")
    elif city:
        loc = await geocoding_service.get_best_match(city)
        if not loc:
            raise HTTPException(status_code=404, detail=f"Location '{city}' could not be resolved.")
    else:
        # Default
        loc = LocationInfo(
            name=settings.DEFAULT_LOCATION_NAME,
            latitude=settings.DEFAULT_LATITUDE,
            longitude=settings.DEFAULT_LONGITUDE,
            country="India",
            state="Uttar Pradesh"
        )

    weather = await weather_service.get_current_weather(loc)
    if not weather:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve live meteorological data from provider right now."
        )

    return weather
