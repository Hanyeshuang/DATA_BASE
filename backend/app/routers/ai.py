from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select, update, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import AIConfig, File, Category
from app.schemas import AIConfigCreate, AIConfigUpdate, AIConfigOut, ChatRequest, ChatResponse
from app.services.ai_service import get_provider

router = APIRouter(prefix="/api/ai", tags=["ai"])


async def get_active_config(session: AsyncSession) -> AIConfig | None:
    result = await session.execute(select(AIConfig).where(AIConfig.is_active == True))
    return result.scalar_one_or_none()


async def build_context(session: AsyncSession) -> str:
    """Build context about the current library for the AI."""
    total_files = await session.execute(select(func.count(File.id)))
    file_count = total_files.scalar() or 0

    cats = await session.execute(select(Category.name))
    cat_names = [row[0] for row in cats.all()]

    recent = await session.execute(
        select(File.original_name, File.file_type, File.created_at)
        .order_by(File.created_at.desc())
        .limit(10)
    )
    recent_files = [
        {"name": r.original_name, "type": r.file_type, "date": str(r.created_at)}
        for r in recent
    ]

    context_parts = [
        f"Total files in library: {file_count}",
        f"Categories: {', '.join(cat_names)}",
        "Recently uploaded files:",
    ]
    for rf in recent_files:
        context_parts.append(f"  - {rf['name']} ({rf['type']}) uploaded {rf['date']}")

    return "\n".join(context_parts)


# ── Chat ──────────────────────────────────────────────────

@router.post("/chat")
async def chat(body: ChatRequest, db: AsyncSession = Depends(get_db)):
    config = await get_active_config(db)
    if not config:
        raise HTTPException(400, "No active AI provider configured. Please set up an AI provider in Settings.")

    provider = get_provider(config)
    context = await build_context(db)
    reply = await provider.chat(body.history + [{"role": "user", "content": body.message}], context)
    return ChatResponse(reply=reply, provider=config.provider, model=config.model_name)


@router.post("/chat/stream")
async def chat_stream(body: ChatRequest, db: AsyncSession = Depends(get_db)):
    config = await get_active_config(db)
    if not config:
        raise HTTPException(400, "No active AI provider configured")

    provider = get_provider(config)
    context = await build_context(db)

    async def generate():
        async for chunk in provider.chat_stream(
            body.history + [{"role": "user", "content": body.message}], context
        ):
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# ── Config CRUD ───────────────────────────────────────────

@router.get("/configs", response_model=list[AIConfigOut])
async def list_configs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AIConfig).order_by(AIConfig.created_at.desc()))
    return result.scalars().all()


@router.post("/configs", response_model=AIConfigOut)
async def create_config(data: AIConfigCreate, db: AsyncSession = Depends(get_db)):
    # If this is the first config, make it active
    count = await db.execute(select(func.count(AIConfig.id)))
    is_first = count.scalar() == 0

    config = AIConfig(
        provider=data.provider,
        name=data.name or data.provider,
        api_url=data.api_url.rstrip("/"),
        api_key=data.api_key,
        model_name=data.model_name,
        is_active=is_first,
    )
    db.add(config)
    await db.flush()
    await db.refresh(config)
    return config


@router.put("/configs/{config_id}", response_model=AIConfigOut)
async def update_config(config_id: int, data: AIConfigUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AIConfig).where(AIConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(404, "Config not found")

    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        if "api_url" in update_data:
            update_data["api_url"] = update_data["api_url"].rstrip("/")
        stmt = update(AIConfig).where(AIConfig.id == config_id).values(**update_data)
        await db.execute(stmt)
        await db.flush()
        await db.refresh(config)
    return config


@router.delete("/configs/{config_id}")
async def delete_config(config_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AIConfig).where(AIConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(404, "Config not found")
    await db.delete(config)
    await db.flush()
    return {"ok": True}


@router.post("/configs/{config_id}/activate", response_model=AIConfigOut)
async def activate_config(config_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AIConfig).where(AIConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(404, "Config not found")

    # Deactivate all, then activate the selected one
    await db.execute(update(AIConfig).values(is_active=False))
    await db.execute(update(AIConfig).where(AIConfig.id == config_id).values(is_active=True))
    await db.flush()
    await db.refresh(config)
    return config
