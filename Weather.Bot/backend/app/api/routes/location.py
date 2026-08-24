from fastapi import APIRouter, HTTPException, Query
from app.schemas.location import GeocodeResponse, GeocodeRequest
from app.services.geocoding_service import geocoding_service

router = APIRouter()


@router.post("/location/geocode", response_model=GeocodeResponse)
async def geocode_location_post(req: GeocodeRequest):
    """Searches and geocodes place names into coordinates."""
    results = await geocoding_service.search_location(req.query, count=req.count)
    return GeocodeResponse(results=results, query=req.query)


@router.get("/location/search", response_model=GeocodeResponse)
async def search_location_get(
    q: str = Query(..., min_length=2, description="Place or city name"),
    count: int = Query(default=5, ge=1, le=10)
):
    """GET endpoint for location search autocomplete."""
    results = await geocoding_service.search_location(q, count=count)
    return GeocodeResponse(results=results, query=q)
