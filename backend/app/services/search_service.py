from sqlalchemy import select, func, text, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import File, Category
from app.schemas import SearchParams


async def search_files(
    session: AsyncSession,
    params: SearchParams,
) -> tuple[list[dict], int]:
    """Full-text search using PostgreSQL tsvector with ranking."""
    # Build tsquery from search terms
    query_terms = " & ".join(params.q.split())

    # Use plainto_tsquery for simpler matching, or to_tsquery for boolean logic
    search_sql = text("""
        SELECT f.id, f.original_name, f.stored_name, f.file_type, f.mime_type,
               f.file_size, f.extension, f.category_id, f.tags, f.description,
               f.ai_keywords, f.created_at, f.updated_at,
               ts_rank(f.search_vector, to_tsquery('simple', :query)) AS rank,
               ts_headline('simple', coalesce(f.original_name, '') || ' ' ||
                           coalesce(array_to_string(f.tags, ' '), '') || ' ' ||
                           coalesce(f.description, ''),
                           to_tsquery('simple', :query),
                           'StartSel=<mark>, StopSel=</mark>, MaxWords=30, MinWords=10') AS headline
        FROM files f
        WHERE f.search_vector @@ to_tsquery('simple', :query)
    """)

    # Add filters
    base_query = """
        SELECT f.id, f.original_name, f.stored_name, f.file_type, f.mime_type,
               f.file_size, f.extension, f.category_id, f.tags, f.description,
               f.ai_keywords, f.created_at, f.updated_at,
               ts_rank(f.search_vector, to_tsquery('simple', :query)) AS rank,
               ts_headline('simple', coalesce(f.original_name, '') || ' ' ||
                           coalesce(array_to_string(f.tags, ' '), '') || ' ' ||
                           coalesce(f.description, ''),
                           to_tsquery('simple', :query),
                           'StartSel=<mark>, StopSel=</mark>, MaxWords=30, MinWords=10') AS headline
        FROM files f
        WHERE f.search_vector @@ to_tsquery('simple', :query)
    """

    count_sql = """
        SELECT COUNT(*) FROM files f
        WHERE f.search_vector @@ to_tsquery('simple', :query)
    """

    filter_clauses = ""
    filter_params = {"query": query_terms}

    if params.category_id:
        filter_clauses += " AND f.category_id = :category_id"
        filter_params["category_id"] = params.category_id
    if params.file_type:
        filter_clauses += " AND f.file_type = :file_type"
        filter_params["file_type"] = params.file_type

    # Count total
    count_result = await session.execute(
        text(count_sql + filter_clauses), filter_params
    )
    total = count_result.scalar() or 0

    # Fetch results
    offset = (params.page - 1) * params.page_size
    full_query = (
        base_query + filter_clauses +
        " ORDER BY rank DESC" +
        f" LIMIT {params.page_size} OFFSET {offset}"
    )

    result = await session.execute(text(full_query), filter_params)
    rows = result.mappings().all()

    # Enrich with category names
    items = []
    for row in rows:
        item = dict(row)
        item["tags"] = item["tags"] or []
        item["ai_keywords"] = item["ai_keywords"] or []
        item["description"] = item["description"] or ""
        item["created_at"] = item["created_at"].isoformat() if item["created_at"] else ""
        item["updated_at"] = item["updated_at"].isoformat() if item["updated_at"] else ""
        item["rank"] = float(item["rank"]) if item["rank"] else 0.0

        if item["category_id"]:
            cat_result = await session.execute(
                select(Category.name).where(Category.id == item["category_id"])
            )
            cat_name = cat_result.scalar_one_or_none()
            item["category_name"] = cat_name
        else:
            item["category_name"] = None
        items.append(item)

    return items, total
