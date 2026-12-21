from secrets import token_urlsafe
import pytest
from pydantic import ValidationError
from backend.core.config import Settings


def test_https_settings():
    config = dict(
        APP_ENV="production",
        DEBUG=False,
        DEMO_ACCOUNTS_ENABLED=False,
        SESSION_COOKIE_SECURE=True,
        SESSION_SECRET=token_urlsafe(48),
        FRONTEND_URL="https://app.example.org",
        CORS_ORIGINS=["https://app.example.org"],
    )
    assert Settings(**config).SESSION_COOKIE_SAMESITE == "lax"
    for invalid in (
        dict(DEBUG=True),
        dict(SESSION_COOKIE_SECURE=False),
        dict(DEMO_ACCOUNTS_ENABLED=True),
        dict(CORS_ORIGINS=["*"]),
    ):
        with pytest.raises(ValidationError):
            Settings(**(config | invalid))
