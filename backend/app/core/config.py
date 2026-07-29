from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AIVOA Complaint Management System"
    env: str = "development"

    database_url: str

    groq_api_key: str
    groq_model_main: str = "gemma2-9b-it"
    groq_model_context: str = "llama-3.3-70b-versatile"
    groq_model_vision: str = "qwen/qwen3.6-27b"

    cors_origins: str = "http://localhost:5173"

    upload_dir: str = "./uploads"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()