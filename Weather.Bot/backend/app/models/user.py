from sqlalchemy import Column, String, JSON
from sqlalchemy.orm import relationship
from app.models.base import Base, TimestampMixin


class User(Base, TimestampMixin):
    __tablename__ = "users"

    email = Column(String(255), unique=True, index=True, nullable=True)
    preferred_language = Column(String(10), default="en", nullable=False)
    default_location = Column(String(100), default="Lucknow", nullable=True)
    preferences = Column(JSON, default=dict, nullable=False)

    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
