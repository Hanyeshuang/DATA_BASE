from datetime import datetime
from pydantic import BaseModel, Field


# ── Category ──────────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    icon: str = "folder"


class CategoryUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    icon: str | None = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    icon: str
    is_system: bool
    created_at: datetime
    file_count: int = 0

    model_config = {"from_attributes": True}


# ── File ──────────────────────────────────────────────────

class FileOut(BaseModel):
    id: int
    original_name: str
    stored_name: str
    file_type: str
    mime_type: str | None
    file_size: int
    extension: str | None
    category_id: int | None
    category_name: str | None = None
    tags: list[str] = []
    description: str = ""
    ai_keywords: list[str] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FileUpdate(BaseModel):
    tags: list[str] | None = None
    description: str | None = None
    category_id: int | None = None


class FileListParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
    category_id: int | None = None
    file_type: str | None = None
    sort_by: str = "created_at"


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# ── Search ────────────────────────────────────────────────

class SearchParams(BaseModel):
    q: str = Field(..., min_length=1)
    category_id: int | None = None
    file_type: str | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


class SearchResult(BaseModel):
    file: FileOut
    rank: float
    headline: str = ""


# ── AI Config ─────────────────────────────────────────────

class AIConfigCreate(BaseModel):
    provider: str = Field(..., pattern="^(ollama|deepseek|qwen|mimo|custom)$")
    name: str | None = None
    api_url: str = Field(..., min_length=1)
    api_key: str = ""
    model_name: str = Field(..., min_length=1)


class AIConfigUpdate(BaseModel):
    provider: str | None = None
    name: str | None = None
    api_url: str | None = None
    api_key: str | None = None
    model_name: str | None = None


class AIConfigOut(BaseModel):
    id: int
    provider: str
    name: str | None
    api_url: str
    api_key: str = ""  # masked in real use
    model_name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── AI Chat ───────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: list[dict] = []  # [{"role": "user/assistant", "content": "..."}]


class ChatResponse(BaseModel):
    reply: str
    provider: str
    model: str


# ── Stats ─────────────────────────────────────────────────

class StatsOverview(BaseModel):
    total_files: int
    total_size_bytes: int
    type_distribution: list[dict]  # [{"type": "image", "count": 10, "size": 1234}]
    category_distribution: list[dict]


class UploadTrend(BaseModel):
    date: str
    count: int
    total_size: int


# ── Classification ────────────────────────────────────────

class ClassificationSuggestion(BaseModel):
    category_id: int | None = None
    category_name: str = ""
    confidence: float = 0.0
