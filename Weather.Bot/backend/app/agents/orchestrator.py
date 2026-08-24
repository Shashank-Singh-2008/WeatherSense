import re
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import logger
from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse, AdvisoryData
from app.schemas.location import LocationInfo
from app.schemas.weather import WeatherResponse
from app.schemas.forecast import ForecastResponse
from app.schemas.alert import AlertsResponse
from app.schemas.climate import ClimateTrendResponse

from app.utils.dates import parse_relative_date_query
from app.services.geocoding_service import geocoding_service, POPULAR_LOCATIONS
from app.services.conversation_service import conversation_service
from app.services.llm_service import llm_service
from app.prompts.system_prompt import WEATHERGPT_SYSTEM_PROMPT, WEATHERGPT_GROUNDED_PROMPT_TEMPLATE

from app.agents.language_agent import language_agent
from app.agents.weather_agent import weather_agent
from app.agents.forecast_agent import forecast_agent
from app.agents.alert_agent import alert_agent
from app.agents.climate_agent import climate_agent
from app.agents.advisory_agent import advisory_agent


class Orchestrator:
    """
    Master Multi-Agent Orchestrator.
    Dispatches natural language queries to specialized meteorological agents,
    enforces strict grounding, and produces coherent multimodal responses.
    """

    KNOWN_CROPS = {
        "wheat": "Wheat (गेहूं)",
        "gehu": "Wheat (गेहूं)",
        "गेहूं": "Wheat (गेहूं)",
        "rice": "Rice / Paddy (धान)",
        "paddy": "Rice / Paddy (धान)",
        "dhan": "Rice / Paddy (धान)",
        "धान": "Rice / Paddy (धान)",
        "mustard": "Mustard (सरसों)",
        "sarson": "Mustard (सरसों)",
        "सरसों": "Mustard (सरसों)",
        "sugarcane": "Sugarcane (गन्ना)",
        "ganna": "Sugarcane (गन्ना)",
        "गन्ना": "Sugarcane (गन्ना)",
        "cotton": "Cotton (कपास)",
        "kapas": "Cotton (कपास)",
        "कपास": "Cotton (कपास)",
        "maize": "Maize / Corn (मक्का)",
        "makka": "Maize / Corn (मक्का)",
        "potato": "Potato (आलू)",
        "aalu": "Potato (आलू)",
        "आलू": "Potato (आलू)",
        "tomato": "Tomato (टमाटर)",
        "tamatar": "Tomato (टमाटर)"
    }

    async def process_query(
        self,
        request: ChatRequest,
        db: AsyncSession
    ) -> ChatResponse:
        user_query = request.message.strip()
        
        # 1. Language Detection
        detected_language = language_agent.process(user_query, request.preferred_language)

        # 2. Extract Entities & Intent Classification
        intents, entities = self._extract_intents_and_entities(user_query)

        # 3. Handle Database Conversation & Historical Context
        conv = await conversation_service.get_or_create_conversation(
            db=db,
            conversation_id=request.conversation_id,
            user_id=request.user_id,
            location=request.location_name,
            language=detected_language
        )
        conversation_id = conv.id

        history_context, previous_loc = await conversation_service.get_recent_history_context(
            db=db,
            conversation_id=conversation_id,
            limit=4
        )

        # Record User Message
        await conversation_service.add_message(
            db=db,
            conversation_id=conversation_id,
            role="user",
            content=user_query,
            language=detected_language,
            intent=",".join(intents),
            entities=entities
        )

        # 4. Resolve Target Location
        target_location_name = entities.get("location") or request.location_name or previous_loc or conv.current_location or settings.DEFAULT_LOCATION_NAME
        
        # Handle explicit coordinates from browser/request if matching
        if request.latitude and request.longitude and not entities.get("location"):
            location_info = LocationInfo(
                name=request.location_name or "My Location",
                latitude=request.latitude,
                longitude=request.longitude,
                country="India"
            )
        else:
            resolved = await geocoding_service.get_best_match(target_location_name)
            if not resolved:
                # Fallback to default Lucknow
                resolved = LocationInfo(
                    name=target_location_name.title(),
                    latitude=settings.DEFAULT_LATITUDE,
                    longitude=settings.DEFAULT_LONGITUDE,
                    country="India",
                    state="Uttar Pradesh"
                )
            location_info = resolved

        # Update entity with canonical resolved location
        entities["canonical_location"] = location_info.model_dump()

        # 5. Out of Scope Check
        if "OUT_OF_SCOPE" in intents:
            out_of_scope_reply = await llm_service.generate_response(
                prompt=f"USER QUERY: \"{user_query}\"\nDETECTED LANGUAGE: {detected_language}\nTARGET LOCATION: {location_info.name}\nINTENTS: ['OUT_OF_SCOPE']",
                system_prompt=WEATHERGPT_SYSTEM_PROMPT
            )
            await conversation_service.add_message(
                db=db,
                conversation_id=conversation_id,
                role="assistant",
                content=out_of_scope_reply,
                language=detected_language,
                intent="OUT_OF_SCOPE"
            )
            return ChatResponse(
                conversation_id=conversation_id,
                response=out_of_scope_reply,
                detected_language=detected_language,
                intents=intents,
                entities=entities,
                retrieved_at=datetime.now(timezone.utc).isoformat(),
                suggestions=[
                    f"Weather in {location_info.name} right now",
                    f"Will it rain tomorrow in {location_info.name}?",
                    f"Severe weather alerts for {location_info.name}"
                ]
            )

        # 6. Execute Agents & Retrieve Meteorological Data
        weather_payload: Optional[WeatherResponse] = None
        forecast_payload: Optional[ForecastResponse] = None
        alerts_payload: Optional[AlertsResponse] = None
        climate_payload: Optional[ClimateTrendResponse] = None
        advisory_payload: Optional[AdvisoryData] = None

        # Fetch current weather if relevant
        if any(i in intents for i in ["CURRENT_WEATHER", "ALERTS", "AGRI_ADVISORY", "TRAVEL_ADVISORY", "GENERAL_SAFETY"]):
            weather_payload = await weather_agent.execute(location_info)

        # Fetch forecast if relevant
        if any(i in intents for i in ["FORECAST", "AGRI_ADVISORY", "TRAVEL_ADVISORY", "ALERTS"]):
            forecast_payload = await forecast_agent.execute(location_info, days=7, hours=24)

        # Fetch alerts
        if "ALERTS" in intents or (weather_payload or forecast_payload):
            alerts_payload = await alert_agent.execute(location_info, weather=weather_payload, forecast=forecast_payload)

        # Fetch climate trends
        if "CLIMATE_TREND" in intents:
            period = entities.get("period_years", 10)
            climate_payload = await climate_agent.execute(location_info, period_years=period)

        # Generate advisory data if agriculture/travel intent
        if "AGRI_ADVISORY" in intents or entities.get("crop") or entities.get("activity"):
            advisory_payload = advisory_agent.evaluate(
                category="AGRICULTURE" if "AGRI_ADVISORY" in intents or entities.get("crop") else "TRAVEL",
                location=location_info,
                crop_name=entities.get("crop"),
                activity=entities.get("activity"),
                weather=weather_payload,
                forecast=forecast_payload
            )

        # 7. Assemble Grounded Context for LLM
        met_context = self._format_meteorological_context(
            location=location_info,
            weather=weather_payload,
            forecast=forecast_payload,
            alerts=alerts_payload,
            climate=climate_payload,
            advisory=advisory_payload
        )

        grounded_prompt = WEATHERGPT_GROUNDED_PROMPT_TEMPLATE.format(
            system_prompt=WEATHERGPT_SYSTEM_PROMPT,
            conversation_history=history_context or "None",
            user_query=user_query,
            language=detected_language,
            location_name=location_info.name,
            latitude=location_info.latitude,
            longitude=location_info.longitude,
            intents=intents,
            entities=entities,
            meteorological_context=met_context
        )

        # 8. Generate Natural-Language Response via LLM
        llm_response_text = await llm_service.generate_response(grounded_prompt)

        # 9. Persist Assistant Response in DB
        await conversation_service.add_message(
            db=db,
            conversation_id=conversation_id,
            role="assistant",
            content=llm_response_text,
            language=detected_language,
            intent=",".join(intents),
            entities=entities,
            retrieved_data={
                "has_weather": weather_payload is not None,
                "has_forecast": forecast_payload is not None,
                "has_alerts": alerts_payload is not None,
                "has_climate": climate_payload is not None
            },
            source_attribution=weather_payload.source if weather_payload else "Open-Meteo WMO Meteorological System"
        )

        # 10. Generate Contextual Suggestion Chips
        suggestions = self._generate_suggestions(location_info.name, intents, detected_language)

        return ChatResponse(
            conversation_id=conversation_id,
            response=llm_response_text,
            detected_language=detected_language,
            intents=intents,
            entities=entities,
            weather_data=weather_payload,
            forecast_data=forecast_payload,
            alerts_data=alerts_payload,
            climate_data=climate_payload,
            advisory_data=advisory_payload,
            source_attribution=weather_payload.source if weather_payload else "Open-Meteo / ERA5 Reanalysis",
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            suggestions=suggestions
        )

    def _extract_intents_and_entities(self, query: str) -> Tuple[List[str], Dict[str, Any]]:
        q = query.lower()
        intents = []
        entities = {}

        # 1. Location extraction
        for city_key, city_data in POPULAR_LOCATIONS.items():
            if re.search(rf'\b{city_key}\b', q):
                entities["location"] = city_data["name"]
                break

        # Check for Hindi place mentions
        hindi_cities = {
            "लखनऊ": "Lucknow", "दिल्ली": "Delhi", "मुंबई": "Mumbai", "कानपुर": "Kanpur",
            "वाराणसी": "Varanasi", "कोलकाता": "Kolkata", "चेन्नई": "Chennai", "जयपुर": "Jaipur"
        }
        for h_city, eng_city in hindi_cities.items():
            if h_city in query:
                entities["location"] = eng_city
                break

        # 2. Date / Relative Date Extraction
        date_iso, day_offset = parse_relative_date_query(query)
        if date_iso:
            entities["target_date"] = date_iso
            entities["day_offset"] = day_offset

        # 3. Crop Extraction
        for crop_key, crop_label in self.KNOWN_CROPS.items():
            if crop_key in q or crop_key in query:
                entities["crop"] = crop_label
                intents.append("AGRI_ADVISORY")
                break

        # 4. Intent Classification
        if any(w in q for w in ["joke", "president", "capital of", "who is", "solve", "recipe", "code in python", "sing a song"]):
            intents.append("OUT_OF_SCOPE")
            return intents, entities

        if any(w in q for w in ["last 10 years", "trend", "climate", "history", "historical", "pichhle 10 saal", "दस साल", "जलवायु"]):
            intents.append("CLIMATE_TREND")
            entities["period_years"] = 10

        if any(w in q for w in ["alert", "warning", "severe", "cyclone", "flood", "heatwave", "coldwave", "aandhi", "toofan", "चेतावनी", "तूफान"]):
            intents.append("ALERTS")

        if any(w in q for w in ["irrigate", "sinchai", "farmer", "kisan", "crop", "fasal", "kheti", "fertilizer", "सिंचाई", "किसान", "फसल"]):
            if "AGRI_ADVISORY" not in intents:
                intents.append("AGRI_ADVISORY")

        if any(w in q for w in ["outdoor", "travel", "event", "trip", "flight", "match", "ghoomne"]):
            if "TRAVEL_ADVISORY" not in intents:
                intents.append("TRAVEL_ADVISORY")

        if any(w in q for w in ["tomorrow", "kal", "parson", "forecast", "hourly", "next 7 days", "next week", "कल", "परसों", "पूर्वानुमान"]) or day_offset in [1, 2]:
            intents.append("FORECAST")

        # Comparison intent (e.g. Compare Delhi and Mumbai)
        loc_count = sum(1 for city_key in POPULAR_LOCATIONS if re.search(rf'\b{city_key}\b', q))
        if "compare" in q or loc_count >= 2:
            intents.append("COMPARISON")

        # Default fallback to CURRENT_WEATHER if no intent identified
        if not intents:
            intents.append("CURRENT_WEATHER")

        return list(set(intents)), entities

    def _format_meteorological_context(
        self,
        location: LocationInfo,
        weather: Optional[WeatherResponse],
        forecast: Optional[ForecastResponse],
        alerts: Optional[AlertsResponse],
        climate: Optional[ClimateTrendResponse],
        advisory: Optional[AdvisoryData]
    ) -> str:
        lines = [f"Location: {location.name}, {location.state or ''} {location.country or ''}"]

        if weather and weather.current:
            c = weather.current
            lines.append(
                f"[LIVE CURRENT WEATHER]: Temperature: {c.temperature}°C (Feels like: {c.feels_like}°C), "
                f"Condition: {c.condition}, Humidity: {c.humidity}%, Wind: {c.wind_speed} km/h (Direction: {c.wind_direction}°), "
                f"Pressure: {c.pressure} hPa, UV Index: {c.uv_index}, Cloud Cover: {c.cloud_cover}%, Observed: {c.observed_at}"
            )
            if weather.air_quality:
                aq = weather.air_quality
                lines.append(f"[AIR QUALITY]: AQI: {aq.aqi} ({aq.category}), PM2.5: {aq.pm2_5} µg/m³")

        if forecast and forecast.daily:
            lines.append("[FORECAST SUMMARY (Next 3 Days)]:")
            for d in forecast.daily[:3]:
                lines.append(
                    f"  - {d.date} ({d.day_name}): {d.condition}, Max Temp: {d.temperature_max}°C, Min Temp: {d.temperature_min}°C, "
                    f"Rain Chance: {d.precipitation_probability_max}%, Rain Sum: {d.precipitation_sum}mm"
                )

        if alerts and alerts.active_alerts:
            lines.append("[ACTIVE HAZARD ALERTS & WARNINGS]:")
            for a in alerts.active_alerts:
                lines.append(f"  - [{a.severity}] {a.event}: {a.headline} | Instruction: {a.instruction or 'Stay safe'}")

        if climate:
            lines.append(f"[10-YEAR CLIMATE TREND]: {climate.trend_summary}")

        if advisory:
            lines.append(f"[ADVISORY DECISION SUPPORT]: {advisory.advisory_text} -> Action: {advisory.recommendation}")

        return "\n".join(lines)

    def _generate_suggestions(self, loc_name: str, intents: List[str], lang: str) -> List[str]:
        if "hi" in lang:
            return [
                f"{loc_name} में कल का मौसम",
                f"{loc_name} के लिए कृषि मौसम सलाह",
                f"क्या {loc_name} में कोई चेतावनी है?",
                f"{loc_name} का 7-दिवसीय पूर्वानुमान"
            ]
        elif "hinglish" in lang:
            return [
                f"{loc_name} mein kal baarish hogi?",
                f"{loc_name} mein temperature trend",
                f"{loc_name} crop irrigation advice",
                f"Are there any severe weather alerts for {loc_name}?"
            ]
        else:
            return [
                f"Will it rain tomorrow in {loc_name}?",
                f"7-day forecast for {loc_name}",
                f"Has temperature changed over 10 years in {loc_name}?",
                f"Severe weather alerts for {loc_name}"
            ]


orchestrator = Orchestrator()
