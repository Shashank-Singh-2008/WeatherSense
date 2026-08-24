from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.alert import AlertsResponse
from app.schemas.location import LocationInfo
from app.services.alert_service import alert_service
from app.services.weather_service import weather_service
from app.services.forecast_service import forecast_service
from app.services.geocoding_service import geocoding_service
from app.core.config import settings

router = APIRouter()


@router.get("/alerts", response_model=AlertsResponse)
async def get_alerts(
    city: Optional[str] = Query(default=None, description="City name"),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0)
):
    """Fetches active severe weather alerts and hazard advisories."""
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

    # Fetch context for rule evaluation
    weather = await weather_service.get_current_weather(loc)
    forecast = await forecast_service.get_forecast(loc, days=3, hours=24)

    return await alert_service.get_alerts_for_location(loc, weather=weather, forecast=forecast)
