import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import Category, File
from app.schemas import CategoryCreate, CategoryUpdate, CategoryOut
from app.services.classification import set_category_map

router = APIRouter(prefix="/api/categories", tags=["categories"])

SYSTEM_CATEGORIES = [
    ("学习资料", "study", "book-open"),
    ("百科知识", "encyclopedia", "globe"),
    ("人文资料", "humanities", "palette"),
    ("历史数据", "history", "clock"),
    ("地理地图", "geography", "map"),
    ("新闻资料", "news", "newspaper"),
]


def slugify(name: str) -> str:
    name = re.sub(r"[^\w\s-]", "", name.lower())
    return re.sub(r"[-\s]+", "-", name).strip("-")


async def refresh_category_map(session: AsyncSession):
    result = await session.execute(select(Category))
    cats = result.scalars().all()
    cat_map = {c.slug: c.id for c in cats}
    set_category_map(cat_map)


async def seed_system_categories(session: AsyncSession):
    result = await session.execute(select(Category).where(Category.is_system == True))
    existing = result.scalars().all()
    existing_names = {c.name for c in existing}
    for name, slug, icon in SYSTEM_CATEGORIES:
        if name not in existing_names:
            session.add(Category(name=name, slug=slug, icon=icon, is_system=True))
    await session.flush()
    await refresh_category_map(session)


@router.get("", response_model=list[CategoryOut])
async def list_categories(db: AsyncSession = Depends(get_db)):
    await seed_system_categories(db)
    result = await db.execute(
        select(
            Category.id, Category.name, Category.slug, Category.icon,
            Category.is_system, Category.created_at,
            func.count(File.id).label("file_count"),
        )
        .outerjoin(File, File.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.is_system.desc(), Category.name)
    )
    rows = result.all()
    return [
        CategoryOut(
            id=row.id, name=row.name, slug=row.slug, icon=row.icon,
            is_system=row.is_system, created_at=row.created_at,
            file_count=row.file_count,
        )
        for row in rows
    ]


@router.post("", response_model=CategoryOut)
async def create_category(data: CategoryCreate, db: AsyncSession = Depends(get_db)):
    slug = slugify(data.name)
    existing = await db.execute(select(Category).where(Category.slug == slug))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Category already exists")
    cat = Category(name=data.name, slug=slug, icon=data.icon, is_system=False)
    db.add(cat)
    await db.flush()
    await db.refresh(cat)
    await refresh_category_map(db)
    return CategoryOut(
        id=cat.id, name=cat.name, slug=cat.slug, icon=cat.icon,
        is_system=cat.is_system, created_at=cat.created_at, file_count=0,
    )


@router.put("/{category_id}", response_model=CategoryOut)
async def update_category(category_id: int, data: CategoryUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(404, "Category not found")
    if cat.is_system:
        raise HTTPException(400, "Cannot modify system category")

    if data.name is not None:
        cat.name = data.name
        cat.slug = slugify(data.name)
    if data.icon is not None:
        cat.icon = data.icon

    await db.flush()
    await db.refresh(cat)

    count_result = await db.execute(
        select(func.count(File.id)).where(File.category_id == cat.id)
    )
    file_count = count_result.scalar() or 0

    return CategoryOut(
        id=cat.id, name=cat.name, slug=cat.slug, icon=cat.icon,
        is_system=cat.is_system, created_at=cat.created_at, file_count=file_count,
    )


@router.delete("/{category_id}")
async def delete_category(category_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(404, "Category not found")
    if cat.is_system:
        raise HTTPException(400, "Cannot delete system category")
    await db.delete(cat)
    await db.flush()
    await refresh_category_map(db)
    return {"ok": True}
