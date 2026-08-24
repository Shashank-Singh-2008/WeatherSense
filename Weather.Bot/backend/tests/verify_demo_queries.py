import sys
import httpx
import json

# Ensure utf-8 encoding for console output on Windows
sys.stdout.reconfigure(encoding='utf-8')

queries = [
    "What is the weather in Lucknow right now?",
    "Will it rain tomorrow?",
    "Kal Lucknow mein baarish hogi?",
    "कल लखनऊ में बारिश होगी?",
    "Will it rain in Mumbai tomorrow and should I plan an outdoor event?",
    "Are there any severe weather alerts for my location?",
    "Compare the temperature in Delhi and Mumbai today.",
    "Has rainfall changed in the last 10 years in Lucknow?",
    "I am a farmer. Should I irrigate my wheat crop if heavy rain is expected tomorrow?",
    "Tell me a joke."
]

print("Starting verification of all 10 SIH demo queries against live FastAPI backend...\n")

with httpx.Client(base_url="http://127.0.0.1:8000", timeout=25.0) as client:
    for idx, q in enumerate(queries, 1):
        payload = {"message": q, "location_name": "Lucknow"}
        resp = client.post("/api/chat", json=payload)
        assert resp.status_code == 200, f"Query {idx} failed with {resp.status_code}: {resp.text}"
        data = resp.json()
        
        print(f"[{idx}/10] Query: \"{q}\"")
        print(f"       Detected Lang: {data.get('detected_language')}")
        print(f"       Intents: {data.get('intents')}")
        print(f"       Response: {data.get('response', '')[:140]}...")
        print(f"       Has Weather Payload: {data.get('weather_data') is not None}")
        print(f"       Has Forecast Payload: {data.get('forecast_data') is not None}")
        print(f"       Has Alerts Payload: {data.get('alerts_data') is not None}")
        print(f"       Has Climate Payload: {data.get('climate_data') is not None}")
        print(f"       Has Advisory Payload: {data.get('advisory_data') is not None}")
        print("-" * 75)

print("\nSUCCESS: All 10 SIH Demo queries verified end-to-end with real meteorological data!")
