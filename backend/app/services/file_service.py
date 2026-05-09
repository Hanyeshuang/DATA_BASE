import os
import uuid
from pathlib import Path
from sqlalchemy import select, func, delete, update
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import UploadFile

from app.models import File, Category
from app.schemas import FileUpdate, FileListParams, ClassificationSuggestion
from app.utils.file_utils import (
    generate_stored_name, get_mime_type, detect_file_type,
)
from app.services.classification import classify_file
from app.config import settings


async def save_upload(session: AsyncSession, file: UploadFile, category_id: int | None = None) -> File:
    stored_name = generate_stored_name(file.filename or "unnamed")
    mime_type = get_mime_type(file.filename or "")
    file_type = detect_file_type(mime_type)
    _, ext = os.path.splitext(file.filename or "")

    # Ensure upload directory exists
    upload_path = Path(settings.upload_dir)
    upload_path.mkdir(parents=True, exist_ok=True)

    # Determine category subdirectory
    if category_id:
        cat_result = await session.execute(select(Category).where(Category.id == category_id))
        cat = cat_result.scalar_one_or_none()
        cat_dir = cat.slug if cat else "uncategorized"
    else:
        cat_dir = "uncategorized"

    dest_dir = upload_path / cat_dir
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / stored_name

    # Write file
    content = await file.read()
    dest_path.write_bytes(content)

    # Auto-classify
    suggestion: ClassificationSuggestion | None = None
    if not category_id:
        suggestion = classify_file(file.filename or "", "")

    db_file = File(
        original_name=file.filename or "unnamed",
        stored_name=f"{cat_dir}/{stored_name}",
        file_type=file_type,
        mime_type=mime_type,
        file_size=len(content),
        extension=ext.lower() if ext else "",
        category_id=category_id or (suggestion.category_id if suggestion and suggestion.confidence > 0.5 else None),
        tags=[],
        description="",
        ai_keywords=[],
        content_text="",
    )
    session.add(db_file)
    await session.flush()
    await session.refresh(db_file)
    return db_file


async def save_uploads_batch(session: AsyncSession, files: list[UploadFile], category_id: int | None = None) -> list[File]:
    results = []
    for f in files:
        result = await save_upload(session, f, category_id)
        results.append(result)
    return results


async def get_files(
    session: AsyncSession,
    params: FileListParams,
) -> tuple[list[dict], int]:
    base_query = select(File)
    count_query = select(func.count(File.id))

    if params.category_id:
        base_query = base_query.where(File.category_id == params.category_id)
        count_query = count_query.where(File.category_id == params.category_id)
    if params.file_type:
        base_query = base_query.where(File.file_type == params.file_type)
        count_query = count_query.where(File.file_type == params.file_type)

    # Total count
    total_result = await session.execute(count_query)
    total = total_result.scalar() or 0

    # Sort
    sort_col = getattr(File, params.sort_by, File.created_at)
    base_query = base_query.order_by(sort_col.desc())

    # Paginate
    offset = (params.page - 1) * params.page_size
    base_query = base_query.offset(offset).limit(params.page_size)

    result = await session.execute(base_query)
    files = result.scalars().all()

    # Enrich with category name
    items = []
    for f in files:
        d = {
            "id": f.id,
            "original_name": f.original_name,
            "stored_name": f.stored_name,
            "file_type": f.file_type,
            "mime_type": f.mime_type,
            "file_size": f.file_size,
            "extension": f.extension,
            "category_id": f.category_id,
            "category_name": None,
            "tags": f.tags or [],
            "description": f.description or "",
            "ai_keywords": f.ai_keywords or [],
            "created_at": f.created_at,
            "updated_at": f.updated_at,
        }
        if f.category_id:
            cat_result = await session.execute(select(Category.name).where(Category.id == f.category_id))
            cat_name = cat_result.scalar_one_or_none()
            d["category_name"] = cat_name
        items.append(d)
    return items, total


async def get_file_by_id(session: AsyncSession, file_id: int) -> File | None:
    result = await session.execute(select(File).where(File.id == file_id))
    return result.scalar_one_or_none()


async def update_file(session: AsyncSession, file_id: int, data: FileUpdate) -> File | None:
    file = await get_file_by_id(session, file_id)
    if not file:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        stmt = update(File).where(File.id == file_id).values(**update_data)
        await session.execute(stmt)
        await session.flush()
        await session.refresh(file)
    return file


async def delete_file(session: AsyncSession, file_id: int) -> bool:
    file = await get_file_by_id(session, file_id)
    if not file:
        return False

    # Delete from disk
    file_path = Path(settings.upload_dir) / file.stored_name
    if file_path.exists():
        file_path.unlink()

    await session.execute(delete(File).where(File.id == file_id))
    await session.flush()
    return True


async def get_file_path(file_id: int, session: AsyncSession) -> tuple[str, str] | None:
    """Returns (full_path, original_name) or None"""
    file = await get_file_by_id(session, file_id)
    if not file:
        return None
    full_path = Path(settings.upload_dir) / file.stored_name
    if not full_path.exists():
        return None
    return str(full_path), file.original_name
