from sqlalchemy import Column, String, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.models.base import Base, TimestampMixin


class Message(Base, TimestampMixin):
    __tablename__ = "messages"

    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant | system
    content = Column(Text, nullable=False)
    language = Column(String(10), default="en", nullable=False)
    intent = Column(String(50), nullable=True)
    entities = Column(JSON, default=dict, nullable=False)
    retrieved_data = Column(JSON, default=dict, nullable=True)
    source_attribution = Column(String(255), nullable=True)

    conversation = relationship("Conversation", back_populates="messages")
