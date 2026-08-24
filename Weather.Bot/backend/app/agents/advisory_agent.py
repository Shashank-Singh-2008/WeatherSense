from typing import Optional
from app.schemas.chat import AdvisoryData
from app.schemas.location import LocationInfo
from app.schemas.weather import WeatherResponse
from app.schemas.forecast import ForecastResponse


class AdvisoryAgent:
    """Agent producing domain-specific agricultural, travel, outdoor, and safety intelligence."""

    def evaluate(
        self,
        category: str,
        location: LocationInfo,
        crop_name: Optional[str] = None,
        activity: Optional[str] = None,
        weather: Optional[WeatherResponse] = None,
        forecast: Optional[ForecastResponse] = None
    ) -> AdvisoryData:
        cat = category.upper()
        
        # 1. Agriculture / Farming Advisory
        if cat == "AGRICULTURE" or crop_name:
            crop = crop_name or "standing crops"
            # Analyze next 48h rain
            rain_48h = 0.0
            max_prob = 0
            if forecast and forecast.daily:
                rain_48h = sum(d.precipitation_sum for d in forecast.daily[:2])
                max_prob = max((d.precipitation_probability_max for d in forecast.daily[:2]), default=0)

            if rain_48h >= 25.0 or max_prob >= 70:
                return AdvisoryData(
                    category="AGRICULTURE",
                    crop_name=crop,
                    advisory_text=f"Heavy precipitation ({round(rain_48h, 1)}mm, {max_prob}% chance) anticipated in {location.name} over the next 48 hours.",
                    recommendation=f"🚫 POSTPONE IRRIGATION & FERTILIZER APPLICATION for {crop}. Ensure proper field drainage to prevent waterlogging and root rot. Delay chemical pesticide spraying.",
                    risk_level="HIGH"
                )
            elif rain_48h < 5.0 and (weather and weather.current.temperature > 35.0):
                return AdvisoryData(
                    category="AGRICULTURE",
                    crop_name=crop,
                    advisory_text=f"High daytime heat ({weather.current.temperature}°C) with negligible rainfall projected for {location.name}.",
                    recommendation=f"💧 MAINTAIN LIGHT IRRIGATION during early morning or evening hours for {crop} to alleviate heat stress. Apply mulch where feasible.",
                    risk_level="MODERATE"
                )
            else:
                return AdvisoryData(
                    category="AGRICULTURE",
                    crop_name=crop,
                    advisory_text=f"Favorable meteorological conditions in {location.name} with moderate moisture levels.",
                    recommendation=f"✅ Proceed with normal agricultural operations, weeding, and scheduled crop management for {crop}.",
                    risk_level="LOW"
                )

        # 2. Travel & Outdoor Advisory
        if cat in ["TRAVEL", "OUTDOOR"] or activity:
            act = activity or "travel/outdoor event"
            if weather and weather.current:
                c = weather.current
                if c.weather_code in [95, 96, 99] or (c.wind_gusts and c.wind_gusts > 50):
                    return AdvisoryData(
                        category="TRAVEL",
                        activity=act,
                        advisory_text=f"Adverse weather ({c.condition}, gusty winds) active in {location.name}.",
                        recommendation=f"⚠️ Postpone outdoor gatherings and avoid unnecessary highway driving. Watch for localized waterlogging or falling branches.",
                        risk_level="HIGH"
                    )
                elif c.temperature >= 40.0:
                    return AdvisoryData(
                        category="OUTDOOR",
                        activity=act,
                        advisory_text=f"Extreme heat ({c.temperature}°C) in {location.name}.",
                        recommendation=f"☀️ Schedule outdoor events in early morning or shaded venues. Ensure adequate hydration stations.",
                        risk_level="MODERATE"
                    )

        # 3. Default General Safety Advisory
        return AdvisoryData(
            category="SAFETY",
            advisory_text=f"Weather conditions in {location.name} are within normal seasonal range.",
            recommendation="Standard seasonal precautions recommended.",
            risk_level="LOW"
        )


advisory_agent = AdvisoryAgent()
