from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/personal_db"
    upload_dir: str = str(Path(__file__).parent.parent / "uploads")
    max_upload_size: int = 500 * 1024 * 1024  # 500MB
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Default pagination
    page_size_default: int = 20
    page_size_max: int = 100

    model_config = {"env_prefix": "APP_", "env_file": ".env"}


settings = Settings()
