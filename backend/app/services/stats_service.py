from datetime import datetime, timedelta, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import File, Category


async def get_overview(session: AsyncSession) -> dict:
    """Get dashboard overview statistics."""
    # Total files and size
    total_result = await session.execute(
        select(func.count(File.id), func.coalesce(func.sum(File.file_size), 0))
    )
    total_files, total_size = total_result.one()

    # Type distribution
    type_result = await session.execute(
        select(
            File.file_type,
            func.count(File.id).label("count"),
            func.coalesce(func.sum(File.file_size), 0).label("size"),
        ).group_by(File.file_type)
    )
    type_dist = [
        {"type": row.file_type, "count": row.count, "size": row.size}
        for row in type_result
    ]

    # Category distribution
    cat_result = await session.execute(
        select(
            Category.id,
            Category.name,
            Category.slug,
            func.count(File.id).label("count"),
            func.coalesce(func.sum(File.file_size), 0).label("size"),
        )
        .outerjoin(File, File.category_id == Category.id)
        .group_by(Category.id, Category.name, Category.slug)
    )
    cat_dist = [
        {"category_id": row.id, "name": row.name, "slug": row.slug,
         "count": row.count, "size": row.size}
        for row in cat_result
    ]

    return {
        "total_files": total_files or 0,
        "total_size_bytes": total_size or 0,
        "type_distribution": type_dist,
        "category_distribution": cat_dist,
    }


async def get_upload_trends(session: AsyncSession, days: int = 30) -> list[dict]:
    """Get daily upload count and size trends for the last N days."""
    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    result = await session.execute(
        select(
            func.date(File.created_at).label("date"),
            func.count(File.id).label("count"),
            func.coalesce(func.sum(File.file_size), 0).label("total_size"),
        )
        .where(File.created_at >= start_date)
        .group_by(func.date(File.created_at))
        .order_by(func.date(File.created_at))
    )
    trends = [
        {"date": str(row.date), "count": row.count, "total_size": row.total_size}
        for row in result
    ]
    return trends
