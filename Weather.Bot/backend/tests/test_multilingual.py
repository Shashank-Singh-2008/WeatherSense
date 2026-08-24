import pytest
from app.services.language_service import language_service
from app.agents.orchestrator import orchestrator


def test_language_detection():
    assert language_service.detect_language("What is the weather in Delhi?") == "en"
    assert language_service.detect_language("कल लखनऊ में बारिश होगी?") == "hi"
    assert language_service.detect_language("Kal Lucknow mein baarish hogi?") == "hinglish"
    assert language_service.detect_language("Aaj ka mausam kaisa hai?") == "hinglish"


def test_hindi_query_entity_extraction():
    intents, entities = orchestrator._extract_intents_and_entities("कल लखनऊ में बारिश होगी?")
    assert "FORECAST" in intents
    assert entities.get("location") == "Lucknow"
    assert entities.get("day_offset") == 1


def test_hinglish_query_entity_extraction():
    intents, entities = orchestrator._extract_intents_and_entities("Kal Lucknow mein baarish hogi?")
    assert "FORECAST" in intents
    assert entities.get("location") == "Lucknow"
    assert entities.get("day_offset") == 1
