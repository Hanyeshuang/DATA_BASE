from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from pathlib import Path
from typing import Optional

from app.database import get_db
from app.schemas import FileOut, FileUpdate, FileListParams, PaginatedResponse, ClassificationSuggestion
from app.services.file_service import (
    save_upload, save_uploads_batch, get_files, get_file_by_id,
    update_file, delete_file, get_file_path,
)
from app.services.classification import classify_file
from app.config import settings

router = APIRouter(prefix="/api/files", tags=["files"])


@router.post("/upload", response_model=list[FileOut])
async def upload_files(
    files: list[UploadFile] = File(...),
    category_id: Optional[int] = Form(None),
    db: AsyncSession = Depends(get_db),
):
    if not files:
        raise HTTPException(400, "No files provided")
    results = await save_uploads_batch(db, files, category_id)
    return results


@router.get("", response_model=PaginatedResponse)
async def list_files(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category_id: Optional[int] = None,
    file_type: Optional[str] = None,
    sort_by: str = "created_at",
    db: AsyncSession = Depends(get_db),
):
    params = FileListParams(
        page=page, page_size=page_size,
        category_id=category_id, file_type=file_type, sort_by=sort_by
    )
    items, total = await get_files(db, params)
    total_pages = max(1, (total + page_size - 1) // page_size)
    return PaginatedResponse(
        items=items, total=total, page=page, page_size=page_size, total_pages=total_pages
    )


@router.get("/{file_id}", response_model=FileOut)
async def get_file(file_id: int, db: AsyncSession = Depends(get_db)):
    f = await get_file_by_id(db, file_id)
    if not f:
        raise HTTPException(404, "File not found")
    return f


@router.put("/{file_id}", response_model=FileOut)
async def update_file_meta(file_id: int, data: FileUpdate, db: AsyncSession = Depends(get_db)):
    f = await update_file(db, file_id, data)
    if not f:
        raise HTTPException(404, "File not found")
    return f


@router.delete("/{file_id}")
async def delete_file_endpoint(file_id: int, db: AsyncSession = Depends(get_db)):
    success = await delete_file(db, file_id)
    if not success:
        raise HTTPException(404, "File not found")
    return {"ok": True}


@router.get("/{file_id}/download")
async def download_file(file_id: int, db: AsyncSession = Depends(get_db)):
    result = await get_file_path(file_id, db)
    if not result:
        raise HTTPException(404, "File not found on disk")
    full_path, original_name = result
    return FileResponse(
        full_path,
        filename=original_name,
        media_type=None,  # auto-detect
    )


@router.post("/classify-preview", response_model=ClassificationSuggestion)
async def classify_preview(filename: str = Form(...), content_text: str = Form("")):
    return classify_file(filename, content_text)
