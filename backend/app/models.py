import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, BigInteger, Boolean, DateTime, Text, ForeignKey, Index, text
)
from sqlalchemy.dialects.postgresql import ARRAY, TSVECTOR
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(100), unique=True, nullable=False)
    icon = Column(String(50), default="folder")
    is_system = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    files = relationship("File", back_populates="category")


class File(Base):
    __tablename__ = "files"

    id = Column(Integer, primary_key=True, autoincrement=True)
    original_name = Column(String(500), nullable=False)
    stored_name = Column(String(255), unique=True, nullable=False)
    file_type = Column(String(20), nullable=False)  # image/video/audio/document/other
    mime_type = Column(String(100))
    file_size = Column(BigInteger, nullable=False)
    extension = Column(String(20))
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True)
    tags = Column(ARRAY(Text), default=list)
    description = Column(Text, default="")
    ai_keywords = Column(ARRAY(Text), default=list)
    content_text = Column(Text, default="")
    search_vector = Column(TSVECTOR)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    category = relationship("Category", back_populates="files")

    __table_args__ = (
        Index("idx_files_search", "search_vector", postgresql_using="gin"),
        Index("idx_files_category", "category_id"),
        Index("idx_files_type", "file_type"),
        Index("idx_files_created", "created_at"),
    )


class AIConfig(Base):
    __tablename__ = "ai_configs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    provider = Column(String(50), nullable=False)  # ollama/deepseek/qwen/mimo/custom
    name = Column(String(100))
    api_url = Column(String(500), nullable=False)
    api_key = Column(String(500), default="")
    model_name = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


# PostgreSQL FTS trigger function (run via raw SQL after table creation)
FTS_TRIGGER_SQL = """
CREATE OR REPLACE FUNCTION files_search_vector_update() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('simple', coalesce(NEW.original_name, '')), 'A') ||
        setweight(to_tsvector('simple', coalesce(array_to_string(NEW.tags, ' '), '')), 'B') ||
        setweight(to_tsvector('simple', coalesce(NEW.description, '')), 'C') ||
        setweight(to_tsvector('simple', coalesce(array_to_string(NEW.ai_keywords, ' '), '')), 'B') ||
        setweight(to_tsvector('simple', coalesce(NEW.content_text, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_files_search_vector ON files;
CREATE TRIGGER trg_files_search_vector
    BEFORE INSERT OR UPDATE ON files
    FOR EACH ROW EXECUTE FUNCTION files_search_vector_update();
"""
