import pytest
from app.db.init_db import init_db
from app.core.cache import cache_service


@pytest.fixture(autouse=True, scope="session")
def anyio_backend():
    return "asyncio"


@pytest.fixture(autouse=True)
async def setup_test_environment():
    """Initializes database schema and cache for test runs."""
    await init_db()
    await cache_service.connect()
    yield
    await cache_service.disconnect()
