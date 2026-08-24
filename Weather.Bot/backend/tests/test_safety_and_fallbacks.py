import pytest
from app.agents.orchestrator import orchestrator
from app.services.llm_service import DeterministicGroundedFallbackLLM


def test_out_of_scope_redirection():
    intents, _ = orchestrator._extract_intents_and_entities("Tell me a joke")
    assert "OUT_OF_SCOPE" in intents

    intents_pres, _ = orchestrator._extract_intents_and_entities("Who is the president of USA?")
    assert "OUT_OF_SCOPE" in intents_pres


@pytest.mark.asyncio
async def test_grounded_fallback_no_hallucination():
    fallback_llm = DeterministicGroundedFallbackLLM()
    
    # Prompt simulating out of scope
    resp_joke = await fallback_llm.generate_response(
        prompt="USER QUERY: \"Tell me a joke\"\nDETECTED LANGUAGE: en\nTARGET LOCATION: Lucknow\nINTENTS: ['OUT_OF_SCOPE']"
    )
    assert "WeatherGPT" in resp_joke
    assert "weather" in resp_joke.lower()

    # Prompt simulating agriculture query
    resp_agri = await fallback_llm.generate_response(
        prompt="USER QUERY: \"Should I irrigate wheat crop?\"\nDETECTED LANGUAGE: en\nTARGET LOCATION: Lucknow\nINTENTS: ['AGRI_ADVISORY']"
    )
    assert "irrigation" in resp_agri.lower() or "advisory" in resp_agri.lower()
    assert "Krishi Vigyan Kendra" in resp_agri or "KVK" in resp_agri
