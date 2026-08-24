import uuid
from typing import Optional, List, Tuple
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.models.conversation import Conversation
from app.models.message import Message
from app.core.logging import logger


class ConversationService:
    """Manages chat conversation lifecycle and persistent conversation memory."""

    async def get_or_create_conversation(
        self,
        db: AsyncSession,
        conversation_id: Optional[str] = None,
        user_id: Optional[str] = None,
        location: Optional[str] = None,
        language: str = "en"
    ) -> Conversation:
        if conversation_id:
            stmt = (
                select(Conversation)
                .where(Conversation.id == conversation_id)
                .options(selectinload(Conversation.messages))
            )
            result = await db.execute(stmt)
            conv = result.scalar_one_or_none()
            if conv:
                if location and not conv.current_location:
                    conv.current_location = location
                return conv

        # Create new conversation
        new_conv = Conversation(
            id=str(uuid.uuid4()) if not conversation_id else conversation_id,
            user_id=user_id,
            title="Weather Session",
            detected_language=language,
            current_location=location or "Lucknow",
            session_metadata={}
        )
        db.add(new_conv)
        await db.commit()
        await db.refresh(new_conv)
        return new_conv

    async def add_message(
        self,
        db: AsyncSession,
        conversation_id: str,
        role: str,
        content: str,
        language: str = "en",
        intent: Optional[str] = None,
        entities: Optional[dict] = None,
        retrieved_data: Optional[dict] = None,
        source_attribution: Optional[str] = None
    ) -> Message:
        msg = Message(
            id=str(uuid.uuid4()),
            conversation_id=conversation_id,
            role=role,
            content=content,
            language=language,
            intent=intent,
            entities=entities or {},
            retrieved_data=retrieved_data or {},
            source_attribution=source_attribution
        )
        db.add(msg)
        await db.commit()
        await db.refresh(msg)
        return msg

    async def get_recent_history_context(
        self,
        db: AsyncSession,
        conversation_id: str,
        limit: int = 6
    ) -> Tuple[str, Optional[str]]:
        """
        Returns recent messages formatted as a dialogue string and extracts last active location.
        """
        stmt = (
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.desc())
            .limit(limit)
        )
        result = await db.execute(stmt)
        messages = list(result.scalars().all())
        messages.reverse()

        last_location = None
        formatted_lines = []
        for m in messages:
            formatted_lines.append(f"{m.role.upper()}: {m.content}")
            if m.entities and isinstance(m.entities, dict):
                loc = m.entities.get("location")
                if loc:
                    last_location = loc

        return "\n".join(formatted_lines), last_location


conversation_service = ConversationService()
