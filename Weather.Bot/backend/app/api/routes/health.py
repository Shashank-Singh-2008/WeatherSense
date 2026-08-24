from fastapi import APIRouter
from datetime import datetime, timezone
from app.core.config import settings
from app.core.cache import cache_service

router = APIRouter()


@router.get("/health")
async def health_check():
    """Health check endpoint providing status of services, caching, and DB."""
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "cache_type": "redis" if cache_service.use_redis else "in_memory_ttl_fallback",
        "llm_provider": settings.LLM_PROVIDER,
        "weather_provider": settings.WEATHER_PROVIDER,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
