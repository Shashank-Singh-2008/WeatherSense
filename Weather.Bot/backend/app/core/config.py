import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    PROJECT_NAME: str = "WeatherGPT"
    PROJECT_DESCRIPTION: str = "AI-Powered Multilingual Weather Intelligence Platform (SIH MVP)"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    
    # LLM API Keys
    GEMINI_API_KEY: str = Field(default="", description="Google Gemini API Key")
    OPENAI_API_KEY: str = Field(default="", description="OpenAI API Key (optional alternative)")
    LLM_PROVIDER: str = Field(default="gemini", description="Primary LLM provider: gemini | openai | fallback")
    LLM_MODEL: str = Field(default="gemini-2.5-flash", description="Default model identifier")
    
    # Meteorological Data Providers
    WEATHER_PROVIDER: str = Field(default="open-meteo", description="Weather data provider: open-meteo | openweathermap")
    OPENWEATHER_API_KEY: str = Field(default="", description="OpenWeatherMap API Key (optional)")
    
    # Database
    DATABASE_URL: str = Field(
        default="sqlite+aiosqlite:///./weathergpt.db",
        description="Database connection URL (PostgreSQL or SQLite)"
    )
    
    # Redis Cache
    REDIS_URL: str = Field(
        default="redis://localhost:6379/0",
        description="Redis connection URL (Falls back to in-memory cache if unreachable)"
    )
    CACHE_DEFAULT_TTL_SECONDS: int = 600  # 10 minutes cache for weather data
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8000",
        "*"
    ]
    
    # Default Coordinates (Lucknow, India - Center of agriculture & UP capital)
    DEFAULT_LOCATION_NAME: str = "Lucknow"
    DEFAULT_LATITUDE: float = 26.8467
    DEFAULT_LONGITUDE: float = 80.9462
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False
    )


settings = Settings()
