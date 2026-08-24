from app.db.database import engine
from app.models.base import Base
# Import all models to ensure they are registered with Base metadata
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.core.logging import logger


async def init_db():
    """Initializes the database schema."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized successfully.")
    except Exception as exc:
        logger.error(f"Failed to initialize database tables: {exc}")
        raise
