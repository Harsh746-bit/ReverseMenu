"""Centralized FastAPI dependency exports for all backend modules."""

from backend.authentication.dependencies import (
    get_current_session_and_user,
    get_current_user,
    require_roles,
    verify_csrf,
)
from backend.core.database import get_db


__all__ = [
    "get_db",
    "get_current_user",
    "get_current_session_and_user",
    "require_roles",
    "verify_csrf",
]
