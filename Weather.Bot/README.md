# 🌤️ WeatherGPT — AI-Powered Weather Intelligence Platform
> **Smart India Hackathon (SIH) MVP Solution**
> *"An AI-powered conversational platform that integrates meteorological datasets, forecasting models, and disaster warning systems to provide accurate, contextual, multilingual weather intelligence through conversational interfaces."*

---

## 🌟 Overview & SIH Alignment

Traditional weather applications deliver dense, hard-to-interpret tables and generic maps that fail non-technical citizens, farmers, and disaster mitigation authorities. Conversely, standard Large Language Models (LLMs) hallucinate live weather statistics, generating dangerous misinformation.

**WeatherGPT** solves this problem statement with a **Multi-Agent Grounded Architecture**:
1. **Zero Hallucination Guarantee:** The LLM is **never** the primary source of truth for live weather data. Queries are routed to specialized meteorological agents that fetch, validate, and normalize real-time WMO observations, ERA5 historical reanalysis, and official warning feeds.
2. **True Multilingual Intelligence:** Native understanding of English, Hindi (हिन्दी), and Hinglish with contextual entity extraction and speech recognition/synthesis.
3. **Severe Disaster Warning Engine:** Evaluates extreme weather thresholds (heatwaves, coldwaves, cyclone winds, heavy rainfall flash flood risks) with clear labeling between **Official Government Warnings (IMD/WMO)** and **AI Meteorological Advisories**.
4. **Agriculture & Crop Decision Support:** Provides actionable irrigation and crop protection advisories (e.g. wheat, paddy, mustard) correlated with upcoming 48-hour precipitation forecasts.
5. **10-Year Historical Climate Analysis:** Computes linear decadal warming trends, rainfall variance, and monthly climatology using Python statistical pipelines.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    User(["👤 User (Text / Voice Input in EN, HI, Hinglish)"]) --> UI["🌐 React + Vite Glassmorphic Dashboard"]
    UI --> API["🚀 FastAPI Stateless REST API"]
    
    API --> Orch["🧠 Master Orchestrator Agent"]
    Orch --> LangAgent["🗣️ Language Agent (Detects Script & Locale)"]
    Orch --> EntityExtract["🔍 Intent & Entity Extractor (Location, Date, Crops, Multi-Intent)"]
    
    EntityExtract --> Geocoding["📍 Geocoding Service (Open-Meteo & Offline Map)"]
    
    EntityExtract --> Router{"Intent Routing"}
    Router -->|Current Weather| WAgent["🌤️ Weather Agent"]
    Router -->|Forecast| FAgent["📅 Forecast Agent"]
    Router -->|Severe Alert| AAgent["⚠️ Alert & Disaster Engine"]
    Router -->|Historical Trends| CAgent["📊 Climate Agent"]
    Router -->|Agri / Travel Advice| AdvAgent["🌾 Advisory Agent"]
    
    WAgent --> ProvFact["🔌 Provider Factory"]
    FAgent --> ProvFact
    AAgent --> ProvFact
    CAgent --> ProvFact
    
    ProvFact --> OpenMeteo["📡 Open-Meteo Global WMO Forecast API"]
    ProvFact --> ClimateArchive["📜 ERA5 Historical Reanalysis Archive"]
    ProvFact --> OWM["🌐 OpenWeatherMap 3.0 (Optional)"]
    
    ProvFact --> Cache["⚡ Redis / In-Memory TTL Cache"]
    
    ProvFact --> Norm["📦 Normalized Meteorological Schema"]
    
    Norm --> GroundedContext["🔒 Grounded Context Assembly"]
    GroundedContext --> LLM["🤖 LLM Service (Google Gemini / OpenAI / Grounded Reasoner)"]
    LLM --> ResponseSynthesizer["📝 Multilingual Response + Rich Cards"]
    ResponseSynthesizer --> UI
    UI --> VoiceOut["🔊 Web Speech Synthesis Audio"]
```

---

## 🚀 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend API** | Python 3.11+, FastAPI, Pydantic v2, Uvicorn, AsyncIO, HTTPX |
| **AI / LLM** | Google Gemini API (`gemini-2.5-flash`), OpenAI API, Deterministic Grounded Reasoner Fallback |
| **Meteorological Data** | Open-Meteo Global WMO Ensemble, ECMWF IFS, ERA5 Reanalysis Archive, OpenWeatherMap |
| **Database & ORM** | PostgreSQL 16, SQLAlchemy 2.0 (Async), Alembic, SQLite (`aiosqlite` local fallback) |
| **Caching** | Redis 7 (`redis.asyncio`) with In-Memory TTL Fallback |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons |
| **Voice & Speech** | Web Speech API (`SpeechRecognition` & `SpeechSynthesis`) |
| **DevOps** | Docker, Docker Compose, Nginx Alpine |

---

## 📂 Project Structure

```
Weather.Bot/
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI App, CORS, Lifespan & Router Registration
│   │   ├── core/
│   │   │   ├── config.py                # Pydantic Settings & Environment Variables
│   │   │   ├── logging.py               # Structured Logging
│   │   │   ├── cache.py                 # Redis & In-Memory TTL Cache Manager
│   │   │   └── security.py              # Input sanitization & coordinate validators
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── health.py            # /health service status
│   │   │       ├── location.py          # /api/location/search & /api/location/geocode
│   │   │       ├── weather.py           # /api/weather/current
│   │   │       ├── forecast.py          # /api/weather/forecast (Hourly & 7-Day)
│   │   │       ├── alerts.py            # /api/alerts (Disaster Warnings)
│   │   │       ├── climate.py           # /api/climate/trend (10-Year Climatology)
│   │   │       └── chat.py              # /api/chat & /api/conversations/{id}
│   │   ├── agents/
│   │   │   ├── orchestrator.py          # Multi-Intent Orchestrator & Grounding Engine
│   │   │   ├── language_agent.py        # Language Identification Agent (EN, HI, Hinglish)
│   │   │   ├── weather_agent.py         # Real-time Observation Agent
│   │   │   ├── forecast_agent.py        # Numerical Prediction Agent
│   │   │   ├── alert_agent.py           # Severe Hazard & Disaster Agent
│   │   │   ├── climate_agent.py         # Historical Dataset Analysis Agent
│   │   │   └── advisory_agent.py        # Agriculture & Travel Advisory Agent
│   │   ├── services/
│   │   │   ├── llm_service.py           # Gemini, OpenAI & Grounded Reasoner Client
│   │   │   ├── geocoding_service.py     # Location Geocoding & Offline City Cache
│   │   │   ├── weather_service.py       # Weather Cache & Service
│   │   │   ├── forecast_service.py      # Forecast Cache & Service
│   │   │   ├── alert_service.py         # Alert Aggregation Service
│   │   │   ├── climate_service.py       # Climate Analysis Service
│   │   │   ├── language_service.py      # Language Detector Service
│   │   │   └── conversation_service.py  # Persistent Chat Memory Service
│   │   ├── integrations/
│   │   │   ├── weather_provider.py      # Open-Meteo & OpenWeatherMap Providers
│   │   │   ├── forecast_provider.py     # High-Resolution Forecast Provider
│   │   │   ├── alert_provider.py        # Disaster Warnings & Hazard Engine
│   │   │   ├── climate_provider.py      # ERA5 Reanalysis Archive Provider
│   │   │   └── provider_factory.py      # Dynamic Provider Factory
│   │   ├── models/
│   │   │   ├── base.py                  # Declarative Base & Timestamps
│   │   │   ├── user.py                  # User Model
│   │   │   ├── conversation.py          # Conversation Session Model
│   │   │   └── message.py               # Message Model
│   │   ├── schemas/
│   │   │   ├── chat.py                  # ChatRequest, ChatResponse, AdvisoryData
│   │   │   ├── weather.py               # CurrentConditions, AirQualityInfo, WeatherResponse
│   │   │   ├── forecast.py              # HourlyForecastPoint, DailyForecastPoint
│   │   │   ├── alert.py                 # WeatherAlert, AlertSeverity, AlertsResponse
│   │   │   ├── climate.py               # ClimateTrendResponse, YearlyStat, MonthlyStat
│   │   │   └── location.py              # LocationInfo, GeocodeResponse
│   │   ├── db/
│   │   │   ├── database.py              # Async SQLAlchemy Engine & Session
│   │   │   └── init_db.py               # Schema Initializer
│   │   ├── prompts/
│   │   │   └── system_prompt.py         # Grounding Prompts & Safety Guardrails
│   │   └── utils/
│   │       ├── dates.py                 # Relative Date Parser (kal, parson, tomorrow)
│   │       └── validators.py            # WMO Weather Codes & AQI Index
│   ├── tests/                           # Pytest Automated Test Suite (17 Tests)
│   │   ├── conftest.py
│   │   ├── test_agents.py
│   │   ├── test_multilingual.py
│   │   ├── test_climate_analysis.py
│   │   ├── test_safety_and_fallbacks.py
│   │   └── test_api_routes.py
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx               # Brand Bar, Location Indicator, Language Switcher
│   │   │   ├── ChatWindow.tsx           # Conversational Stream & Input Area
│   │   │   ├── MessageBubble.tsx        # Message Bubble, Markdown & Speech Synthesis
│   │   │   ├── WeatherCard.tsx          # Real-time Observation Card
│   │   │   ├── ForecastCard.tsx         # 7-Day & 24-Hour Forecast Visualizer
│   │   │   ├── AlertCard.tsx            # Severe Weather & Hazard Banner
│   │   │   ├── ClimateCard.tsx          # 10-Year Historical Climate Analysis Panel
│   │   │   ├── AdvisoryCard.tsx         # Agricultural & Travel Guidance Card
│   │   │   ├── LocationSelector.tsx     # GPS Auto-detect & City Autocomplete Modal
│   │   │   ├── VoiceInput.tsx           # Web Speech API Microphone Recognition
│   │   │   └── QuickSuggestions.tsx     # 10 SIH Demo Query Chips
│   │   ├── pages/
│   │   │   └── Dashboard.tsx            # Main Integrated Responsive Dashboard
│   │   ├── services/
│   │   │   ├── api.ts                   # Backend API REST Client
│   │   │   └── speech.ts                # Web Speech Recognition & Speech Synthesis
│   │   ├── types/
│   │   │   └── index.ts                 # TypeScript Schema Definitions
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css                    # Glassmorphism & Modern Styling
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   ├── nginx.conf
│   └── Dockerfile
│
├── docker-compose.yml                   # Production Full-Stack Containerization
├── .env.example                         # Example Environment Variables
├── .gitignore
└── README.md
```

---

## ⚡ Quick Start Guide

### Option 1: Run with Docker Compose (Recommended)

Start the complete application (FastAPI Backend, React Frontend, PostgreSQL, Redis) with one command:

```bash
# 1. Clone or navigate to the repository
cd Weather.Bot

# 2. Create environment file
cp .env.example .env

# 3. (Optional) Add your Google Gemini API key in .env
# GEMINI_API_KEY=your_gemini_api_key_here

# 4. Launch all containers
docker compose up --build
```

- **Frontend Dashboard:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Backend Docs (Swagger):** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Health Check:** [http://localhost:8000/health](http://localhost:8000/health)

---

### Option 2: Run Locally (Without Docker)

#### Prerequisites
- **Python 3.11+**
- **Node.js 18+ & npm**

#### 1. Setup Backend
```bash
cd backend

# Create virtual environment (optional)
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 2. Setup Frontend
```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧪 Running Automated Tests

WeatherGPT includes a comprehensive Pytest test suite covering all multi-agent features, multi-intent queries, relative dates, climate statistics, multilingual parsing, and safety guardrails.

```bash
cd backend
python -m pytest tests -v
```

**Test Coverage Summary:**
- `test_single_intent_classification` ✅
- `test_multi_intent_decomposition` ✅ (e.g. Lucknow tomorrow + wheat irrigation)
- `test_relative_date_parsing` ✅ ("tomorrow", "kal", "parson", "day after tomorrow")
- `test_advisory_evaluation` ✅ (Agricultural risk calculation)
- `test_health_endpoint` ✅ (`/health`)
- `test_location_search_endpoint` ✅ (`/api/location/search`)
- `test_current_weather_endpoint` ✅ (`/api/weather/current`)
- `test_forecast_endpoint` ✅ (`/api/weather/forecast`)
- `test_alerts_endpoint` ✅ (`/api/alerts`)
- `test_climate_trend_endpoint` ✅ (`/api/climate/trend`)
- `test_chat_endpoint` ✅ (`/api/chat`)
- `test_climate_trend_computation` ✅ (ERA5 historical statistics & slopes)
- `test_language_detection` ✅ (English, Hindi, Hinglish)
- `test_hindi_query_entity_extraction` ✅ (कल लखनऊ में बारिश होगी?)
- `test_hinglish_query_entity_extraction` ✅ (Kal Lucknow mein baarish hogi?)
- `test_out_of_scope_redirection` ✅ ("Tell me a joke")
- `test_grounded_fallback_no_hallucination` ✅ (Zero-hallucination verification)

---

## 🎯 Verification of Hackathon Demo Queries

The platform is designed to handle all core SIH test cases seamlessly:

| # | Demo Query | Agent Flow & Result |
| :--- | :--- | :--- |
| **1** | *"What is the weather in Lucknow right now?"* | Routes to `WeatherAgent`. Fetches live temperature, humidity, wind, and WMO condition. |
| **2** | *"Will it rain tomorrow?"* | Routes to `ForecastAgent`. Evaluates precipitation probability and amounts for target location. |
| **3** | *"Kal Lucknow mein baarish hogi?"* | Detected as Hinglish. Extracts `Location=Lucknow`, `Date=Tomorrow`. Returns natural Hinglish forecast. |
| **4** | *"कल लखनऊ में बारिश होगी?"* | Detected as Hindi Devanagari. Extracts `Location=Lucknow`, `Date=Tomorrow`. Returns pure Hindi forecast. |
| **5** | *"Will it rain in Mumbai tomorrow and should I plan an outdoor event?"* | Multi-intent decomposition: `FORECAST` + `TRAVEL_ADVISORY`. Evaluates event safety based on rain probabilities. |
| **6** | *"Are there any severe weather alerts for my location?"* | Routes to `AlertAgent`. Evaluates heatwaves, gale winds, coldwaves, and active warnings. |
| **7** | *"Compare the temperature in Delhi and Mumbai today."* | Multi-location comparison: Fetches meteorological data for both cities and computes variance. |
| **8** | *"Has rainfall changed in the last 10 years in Lucknow?"* | Routes to `ClimateAgent`. Analyzes ERA5 dataset across 10 years, calculates decadal slopes and anomalies. |
| **9** | *"I am a farmer. Should I irrigate my wheat crop if heavy rain is expected tomorrow?"* | Multi-intent: `FORECAST` + `AGRI_ADVISORY`. Recommends postponing irrigation to prevent waterlogging & nutrient leaching. |
| **10**| *"Tell me a joke."* | **Out-of-scope redirection.** Politely explains WeatherGPT's domain with meteorological query examples. |

---

## 🔌 API Endpoints Reference

### 1. Conversational Chat
`POST /api/chat`
```json
{
  "message": "Will it rain in Lucknow tomorrow and should I irrigate my wheat crop?",
  "location_name": "Lucknow",
  "preferred_language": "en"
}
```

### 2. Live Current Weather
`GET /api/weather/current?city=Lucknow`

### 3. Forecast
`GET /api/weather/forecast?city=Lucknow&days=7`

### 4. Severe Alerts & Warnings
`GET /api/alerts?city=Lucknow`

### 5. Historical Climate Trends
`GET /api/climate/trend?city=Lucknow&period_years=10`

### 6. Geocoding & City Search
`GET /api/location/search?q=Lucknow`

### 7. Health Check
`GET /health`

---

## 🛡️ Disaster & Meteorological Safety Labeling Standards

WeatherGPT enforces strict transparency in all alerts:
- **`⚠️ OFFICIAL WARNING`**: Sourced directly from certified meteorological agencies (IMD, WMO, ECMWF).
- **`🟡 AI ADVISORY`**: Computed via rule-based numerical hazard algorithms.
- **Severity Tiers**: `NORMAL` | `ADVISORY` | `WATCH` | `WARNING` | `SEVERE`.

---

## 👥 Contributors & Hackathon Team
Built with ❤️ for **Smart India Hackathon**.
WeatherGPT — Accurate, Contextual, Multilingual Weather Intelligence.
