import pytest
from app.integrations.climate_provider import OpenMeteoArchiveClimateProvider
from app.schemas.location import LocationInfo


@pytest.mark.asyncio
async def test_climate_trend_computation():
    provider = OpenMeteoArchiveClimateProvider()
    loc = LocationInfo(name="Lucknow", latitude=26.8467, longitude=80.9462, country="India")
    
    result = await provider.get_climate_trend(location=loc, period_years=10)
    assert result is not None
    assert result.period_years == 10
    assert result.location.name == "Lucknow"
    assert len(result.yearly_data) == 10
    assert len(result.monthly_climatology) == 12
    assert isinstance(result.temperature_trend_per_decade, float)
    assert isinstance(result.historical_avg_temperature, float)
    assert result.historical_avg_temperature > 0
