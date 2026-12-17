from functools import lru_cache
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "Health Report Interpreter API"
    app_version: str = "1.0.0"
    max_upload_size_mb: int = 20
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    ai_provider: str = "groq"
    ai_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("GROQ_API_KEY", "AI_API_KEY"),
    )
    ai_model: str = "openai/gpt-oss-20b"
    ai_base_url: str = "https://api.groq.com/openai/v1"
    ai_timeout_seconds: float = 30.0

    ocr_enabled: bool = True
    tesseract_cmd: str = ""
    ocr_languages: str = "eng"
    ocr_dpi: int = 300

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_real_ai_credentials(self) -> bool:
        key = (self.ai_api_key or "").strip()
        return bool(key) and key != "your_api_key_here"


@lru_cache
def get_settings() -> Settings:
    return Settings()
