"""Centralized application configuration with production safety validation."""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


_INSECURE_SECRET_MARKERS = {
    "",
    "changeme",
    "change-me",
    "secret",
    "dev-secret",
    "replace-with-secure-random-secret",
    "insecure-dev-secret-change-in-production",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    APP_NAME: str = "ReverseMenu API"
    APP_VERSION: str = "0.1.0"
    APP_ENV: Literal["development", "test", "staging", "production"] = "development"
    DEBUG: bool = True

    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:8000"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = "postgresql+psycopg://reversemenu:reversemenu_dev_pass@postgres:5432/reversemenu"

    SESSION_SECRET: str = "dev-only-session-secret-replace-before-production-32chars"
    SESSION_EXPIRE_MINUTES: int = Field(default=720, ge=5, le=43200)
    SESSION_IDLE_TIMEOUT_MINUTES: int = Field(default=120, ge=5, le=10080)
    SESSION_COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    SESSION_COOKIE_SECURE: bool = False

    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    AUTH_RATE_LIMIT_MAX_ATTEMPTS: int = Field(default=10, ge=1, le=100)
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = Field(default=60, ge=10, le=3600)

    MCP_MODE: Literal["mock", "disabled", "live"] = "mock"
    MCP_SERVER_URL: str = ""
    MCP_API_KEY: str = ""
    MCP_TIMEOUT_SECONDS: float = Field(default=10.0, ge=1.0, le=60.0)

    SIM_FEE: int = Field(1000, ge=0)
    SIM_DELIVERY: int = Field(500, ge=0)
    SIM_TAX: int = Field(200, ge=0)
    SIM_VARIABLE_COST: int = Field(4800, ge=0)
    DEMO_ACCOUNTS_ENABLED: bool = True
    DEMO_STUDENT_PASSWORD: str = "StudentDemo@123"
    DEMO_RESTAURANT_PASSWORD: str = "RestaurantDemo@123"
    DEMO_DELIVERY_PASSWORD: str = "DeliveryDemo@123"
    DEMO_ADMIN_PASSWORD: str = "AdminDemo@123"
    DEMO_DELIVERY_CAPACITY: int = Field(default=15, ge=1, le=100)

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def validate_production_constraints(self) -> "Settings":
        if self.APP_ENV == "production":
            if self.DEBUG or self.SESSION_SECRET == type(self).model_fields["SESSION_SECRET"].default:
                raise ValueError("Disable debug and supply a production session secret.")
            if (
                not self.CORS_ORIGINS
                or self.FRONTEND_URL not in self.CORS_ORIGINS
                or any(not origin.startswith("https://") for origin in self.CORS_ORIGINS)
            ):
                raise ValueError("Explicit HTTPS frontend origin required.")
            if not self.SESSION_SECRET or self.SESSION_SECRET.strip().lower() in _INSECURE_SECRET_MARKERS:
                raise ValueError("SESSION_SECRET must be set to a strong non-default secret in production.")
            if len(self.SESSION_SECRET) < 32:
                raise ValueError("SESSION_SECRET must be at least 32 characters in production.")
            if self.DEMO_ACCOUNTS_ENABLED:
                raise ValueError("DEMO_ACCOUNTS_ENABLED must be false in production.")
            if any(origin == "*" for origin in self.CORS_ORIGINS):
                raise ValueError(
                    "Wildcard CORS_ORIGINS ('*') is forbidden with credentialed cookies in production."
                )
            if not self.SESSION_COOKIE_SECURE:
                raise ValueError("SESSION_COOKIE_SECURE must be true in production.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
