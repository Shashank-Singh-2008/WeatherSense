import pytest
import httpx
from app.main import app


@pytest.mark.asyncio
async def test_health_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "healthy"
        assert data["service"] == "WeatherGPT"


@pytest.mark.asyncio
async def test_location_search_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/location/search?q=Lucknow")
        assert res.status_code == 200
        data = res.json()
        assert len(data["results"]) > 0
        assert data["results"][0]["name"] == "Lucknow"


@pytest.mark.asyncio
async def test_current_weather_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/weather/current?city=Lucknow")
        assert res.status_code == 200
        data = res.json()
        assert data["location"]["name"] == "Lucknow"
        assert "temperature" in data["current"]
        assert "humidity" in data["current"]


@pytest.mark.asyncio
async def test_forecast_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/weather/forecast?city=Lucknow&days=3")
        assert res.status_code == 200
        data = res.json()
        assert len(data["daily"]) == 3
        assert len(data["hourly"]) > 0


@pytest.mark.asyncio
async def test_alerts_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/alerts?city=Lucknow")
        assert res.status_code == 200
        data = res.json()
        assert "active_alerts" in data


@pytest.mark.asyncio
async def test_climate_trend_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/climate/trend?city=Lucknow&period_years=5")
        assert res.status_code == 200
        data = res.json()
        assert data["period_years"] == 5
        assert len(data["yearly_data"]) == 5


@pytest.mark.asyncio
async def test_chat_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        payload = {
            "message": "What is the weather in Lucknow right now?",
            "location_name": "Lucknow"
        }
        res = await ac.post("/api/chat", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert "response" in data
        assert data["weather_data"] is not None
        assert data["weather_data"]["location"]["name"] == "Lucknow"
