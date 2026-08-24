from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.logging import logger
from app.core.cache import cache_service
from app.db.init_db import init_db

# Import Route Modules
from app.api.routes.health import router as health_router
from app.api.routes.location import router as location_router
from app.api.routes.weather import router as weather_router
from app.api.routes.forecast import router as forecast_router
from app.api.routes.alerts import router as alerts_router
from app.api.routes.climate import router as climate_router
from app.api.routes.chat import router as chat_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle events."""
    logger.info(f"Starting {settings.PROJECT_NAME} v{settings.VERSION}...")
    # Initialize DB tables
    await init_db()
    # Connect cache
    await cache_service.connect()
    yield
    # Teardown
    await cache_service.disconnect()
    logger.info(f"Shutting down {settings.PROJECT_NAME}...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(health_router, tags=["Health"])
app.include_router(chat_router, prefix=settings.API_V1_STR, tags=["Chat & Conversations"])
app.include_router(weather_router, prefix=settings.API_V1_STR, tags=["Current Weather"])
app.include_router(forecast_router, prefix=settings.API_V1_STR, tags=["Forecasts"])
app.include_router(alerts_router, prefix=settings.API_V1_STR, tags=["Disaster Alerts"])
app.include_router(climate_router, prefix=settings.API_V1_STR, tags=["Climate Trends"])
app.include_router(location_router, prefix=settings.API_V1_STR, tags=["Geocoding & Location"])


@app.get("/")
async def root():
    return {
        "app": settings.PROJECT_NAME,
        "tagline": "Your AI-Powered Meteorological Intelligence Assistant",
        "version": settings.VERSION,
        "docs": "/docs",
        "health": "/health"
    }
