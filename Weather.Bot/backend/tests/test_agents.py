import pytest
from app.agents.orchestrator import orchestrator
from app.agents.language_agent import language_agent
from app.agents.advisory_agent import advisory_agent
from app.schemas.location import LocationInfo


def test_single_intent_classification():
    intents, entities = orchestrator._extract_intents_and_entities("What is the weather in Lucknow right now?")
    assert "CURRENT_WEATHER" in intents
    assert entities.get("location") == "Lucknow"


def test_multi_intent_decomposition():
    # Prompt explicit query: "Will it rain in Lucknow tomorrow and should I irrigate my wheat crop?"
    query = "Will it rain in Lucknow tomorrow and should I irrigate my wheat crop?"
    intents, entities = orchestrator._extract_intents_and_entities(query)
    
    assert "FORECAST" in intents
    assert "AGRI_ADVISORY" in intents
    assert entities.get("location") == "Lucknow"
    assert entities.get("day_offset") == 1
    assert "wheat" in entities.get("crop", "").lower()


def test_relative_date_parsing():
    _, entities_tomorrow = orchestrator._extract_intents_and_entities("Weather in Mumbai tomorrow")
    assert entities_tomorrow.get("day_offset") == 1

    _, entities_parson = orchestrator._extract_intents_and_entities("Parson Delhi mein mausam kaisa hoga?")
    assert entities_parson.get("day_offset") == 2


def test_advisory_evaluation():
    loc = LocationInfo(name="Lucknow", latitude=26.84, longitude=80.94)
    advisory = advisory_agent.evaluate(
        category="AGRICULTURE",
        location=loc,
        crop_name="Wheat"
    )
    assert advisory.category == "AGRICULTURE"
    assert "Wheat" in (advisory.crop_name or "")
    assert advisory.risk_level in ["LOW", "MODERATE", "HIGH"]
