from sqlalchemy import Column, String, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.models.base import Base, TimestampMixin


class Conversation(Base, TimestampMixin):
    __tablename__ = "conversations"

    title = Column(String(255), default="Weather Query", nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    detected_language = Column(String(10), default="en", nullable=False)
    current_location = Column(String(100), nullable=True)
    session_metadata = Column(JSON, default=dict, nullable=False)

    user = relationship("User", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at")
