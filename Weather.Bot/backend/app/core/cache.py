import json
import time
from typing import Any, Optional
import redis.asyncio as aioredis
from app.core.config import settings
from app.core.logging import logger


class InMemoryCache:
    """Fallback in-memory cache with TTL support."""
    
    def __init__(self):
        self._store: dict[str, tuple[Any, float]] = {}

    async def get(self, key: str) -> Optional[Any]:
        if key in self._store:
            data, expire_at = self._store[key]
            if time.time() < expire_at:
                return data
            else:
                del self._store[key]
        return None

    async def set(self, key: str, value: Any, ttl: int = 600) -> bool:
        expire_at = time.time() + ttl
        self._store[key] = (value, expire_at)
        return True

    async def delete(self, key: str) -> bool:
        if key in self._store:
            del self._store[key]
            return True
        return False

    async def clear(self) -> None:
        self._store.clear()


class CacheService:
    """High-level async caching service using Redis or In-Memory fallback."""
    
    def __init__(self):
        self.redis_client: Optional[aioredis.Redis] = None
        self.memory_fallback = InMemoryCache()
        self.use_redis = False

    async def connect(self):
        try:
            self.redis_client = aioredis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=2.0
            )
            # Ping test
            await self.redis_client.ping()
            self.use_redis = True
            logger.info("Connected successfully to Redis cache.")
        except Exception as exc:
            self.use_redis = False
            logger.warning(f"Redis unavailable ({exc}). Using In-Memory TTL Cache fallback.")

    async def disconnect(self):
        if self.redis_client and self.use_redis:
            try:
                await self.redis_client.close()
            except Exception as e:
                logger.debug(f"Redis close notice: {e}")

    async def get(self, key: str) -> Optional[Any]:
        if self.use_redis and self.redis_client:
            try:
                data = await self.redis_client.get(key)
                if data is not None:
                    return json.loads(data)
                return None
            except Exception as exc:
                logger.warning(f"Redis get failed: {exc}. Reading from memory cache.")
                return await self.memory_fallback.get(key)
        return await self.memory_fallback.get(key)

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        ttl = ttl or settings.CACHE_DEFAULT_TTL_SECONDS
        if self.use_redis and self.redis_client:
            try:
                serialized = json.dumps(value, default=str)
                await self.redis_client.set(key, serialized, ex=ttl)
                return True
            except Exception as exc:
                logger.warning(f"Redis set failed: {exc}. Writing to memory cache.")
                return await self.memory_fallback.set(key, value, ttl=ttl)
        return await self.memory_fallback.set(key, value, ttl=ttl)

    async def delete(self, key: str) -> bool:
        if self.use_redis and self.redis_client:
            try:
                await self.redis_client.delete(key)
            except Exception:
                pass
        return await self.memory_fallback.delete(key)


cache_service = CacheService()
