from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.services.stats_service import get_overview, get_upload_trends

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/overview")
async def overview(db: AsyncSession = Depends(get_db)):
    return await get_overview(db)


@router.get("/trends")
async def trends(days: int = Query(30, ge=1, le=365), db: AsyncSession = Depends(get_db)):
    return await get_upload_trends(db, days)
