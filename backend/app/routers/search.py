from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas import SearchParams, SearchResult, PaginatedResponse
from app.services.search_service import search_files

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("", response_model=PaginatedResponse)
async def search(
    q: str = Query(..., min_length=1),
    category_id: int | None = None,
    file_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    params = SearchParams(
        q=q, category_id=category_id, file_type=file_type,
        page=page, page_size=page_size,
    )
    items, total = await search_files(db, params)
    total_pages = max(1, (total + page_size - 1) // page_size)
    return PaginatedResponse(
        items=items, total=total, page=page, page_size=page_size,
        total_pages=total_pages,
    )
