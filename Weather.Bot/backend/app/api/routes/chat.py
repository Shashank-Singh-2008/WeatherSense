from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.database import get_db
from app.schemas.chat import ChatRequest, ChatResponse, ConversationHistoryResponse, MessageHistoryItem
from app.agents.orchestrator import orchestrator
from app.models.conversation import Conversation
from app.core.logging import logger

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Primary conversational endpoint for WeatherGPT.
    Executes intent classification, entity extraction, meteorological data aggregation,
    and grounded natural language generation.
    """
    try:
        return await orchestrator.process_query(request, db)
    except Exception as exc:
        logger.error(f"Error processing chat query: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred while processing your weather query: {str(exc)}"
        )


@router.get("/conversations/{conversation_id}", response_model=ConversationHistoryResponse)
async def get_conversation_history(
    conversation_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Retrieves full conversation transcript and metadata."""
    stmt = (
        select(Conversation)
        .where(Conversation.id == conversation_id)
        .options(selectinload(Conversation.messages))
    )
    result = await db.execute(stmt)
    conv = result.scalar_one_or_none()
    
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    messages_list = [
        MessageHistoryItem(
            id=m.id,
            role=m.role,
            content=m.content,
            created_at=m.created_at.isoformat() if m.created_at else "",
            intents=m.intent.split(",") if m.intent else []
        )
        for m in conv.messages
    ]

    return ConversationHistoryResponse(
        conversation_id=conv.id,
        title=conv.title,
        detected_language=conv.detected_language,
        current_location=conv.current_location,
        messages=messages_list
    )
