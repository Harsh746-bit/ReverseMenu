"""Pydantic schemas for authentication endpoints."""

from datetime import datetime
import re

from pydantic import BaseModel, Field, field_validator


_EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not _EMAIL_REGEX.match(cleaned):
            raise ValueError("Invalid email address format")
        return cleaned


class UserSummary(BaseModel):
    id: int
    full_name: str
    email: str
    phone_number: str | None = None
    role: str
    is_active: bool
    is_verified: bool
    is_demo: bool
    last_login_at: datetime | None = None


class LoginResponseData(BaseModel):
    user: UserSummary
    csrf_token: str


class CsrfResponseData(BaseModel):
    csrf_token: str


class LogoutResponseData(BaseModel):
    logged_out: bool = True
