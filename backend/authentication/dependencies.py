"""FastAPI dependencies for authentication, role-based access control, and CSRF."""

from collections.abc import Callable

from fastapi import Cookie, Depends, Header
from sqlalchemy.orm import Session as DbSession

from backend.authentication.models import Session as AuthSession, User
from backend.authentication.service import validate_session_token
from backend.core.constants import CSRF_COOKIE_NAME, CSRF_HEADER_NAME, RoleName, SESSION_COOKIE_NAME
from backend.core.database import get_db
from backend.core.exceptions import AuthorizationError, CSRFError


def get_current_session_and_user(
    db: DbSession = Depends(get_db),
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> tuple[User, AuthSession]:
    return validate_session_token(db, session_token)


def get_current_user(
    user_and_session: tuple[User, AuthSession] = Depends(get_current_session_and_user),
) -> User:
    return user_and_session[0]


def require_roles(*allowed_roles: RoleName) -> Callable[[User], User]:
    allowed_names = {role.value for role in allowed_roles}

    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role.name not in allowed_names:
            raise AuthorizationError("You do not have permission to access this resource.")
        return current_user

    return role_checker


def verify_csrf(
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE_NAME),
    csrf_header: str | None = Header(default=None, alias=CSRF_HEADER_NAME),
) -> None:
    from backend.core.security import constant_time_compare

    if not constant_time_compare(csrf_cookie, csrf_header):
        raise CSRFError("Invalid or missing CSRF token")
