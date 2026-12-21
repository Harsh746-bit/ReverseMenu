"""Authentication HTTP routes: login, logout, current user, and CSRF."""

from fastapi import APIRouter, Cookie, Depends, Request, Response, status
from sqlalchemy.orm import Session as DbSession

from backend.authentication.dependencies import get_current_user, verify_csrf
from backend.authentication.models import User
from backend.authentication.schemas import (
    CsrfResponseData,
    LoginRequest,
    LoginResponseData,
    LogoutResponseData,
    UserSummary,
)
from backend.authentication.service import (
    authenticate_and_create_session,
    logout_session,
    to_user_summary,
)
from backend.core.config import get_settings
from backend.core.constants import CSRF_COOKIE_NAME, SESSION_COOKIE_NAME
from backend.core.database import get_db
from backend.core.schemas import SuccessResponse
from backend.core.security import generate_csrf_token


router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, raw_session_token: str, csrf_token: str) -> None:
    settings = get_settings()
    max_age_seconds = settings.SESSION_EXPIRE_MINUTES * 60
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw_session_token,
        httponly=True,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite=settings.SESSION_COOKIE_SAMESITE,
        max_age=max_age_seconds,
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite=settings.SESSION_COOKIE_SAMESITE,
        max_age=max_age_seconds,
        path="/",
    )


@router.get("/csrf", response_model=SuccessResponse[CsrfResponseData])
def get_csrf_token(
    response: Response,
    existing_csrf: str | None = Cookie(default=None, alias=CSRF_COOKIE_NAME),
) -> SuccessResponse[CsrfResponseData]:
    settings = get_settings()
    token = existing_csrf or generate_csrf_token()
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=token,
        httponly=False,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite=settings.SESSION_COOKIE_SAMESITE,
        max_age=settings.SESSION_EXPIRE_MINUTES * 60,
        path="/",
    )
    return SuccessResponse(data=CsrfResponseData(csrf_token=token), message="CSRF token issued")


@router.post("/login", response_model=SuccessResponse[LoginResponseData], status_code=status.HTTP_200_OK)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DbSession = Depends(get_db),
    existing_session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> SuccessResponse[LoginResponseData]:
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("User-Agent")

    user, raw_token, csrf_token, _expires_at = authenticate_and_create_session(
        db=db,
        email=payload.email,
        password=payload.password,
        client_ip=client_ip,
        user_agent=user_agent,
        existing_raw_token=existing_session_token,
    )
    _set_auth_cookies(response, raw_token, csrf_token)
    return SuccessResponse(
        data=LoginResponseData(user=to_user_summary(user), csrf_token=csrf_token),
        message="Login successful",
    )


@router.post(
    "/logout",
    response_model=SuccessResponse[LogoutResponseData],
    dependencies=[Depends(verify_csrf)],
)
def logout(
    response: Response,
    db: DbSession = Depends(get_db),
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> SuccessResponse[LogoutResponseData]:
    logout_session(db, session_token)
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    response.delete_cookie(key=CSRF_COOKIE_NAME, path="/")
    return SuccessResponse(data=LogoutResponseData(logged_out=True), message="Logged out successfully")


@router.get("/me", response_model=SuccessResponse[UserSummary])
def get_me(current_user: User = Depends(get_current_user)) -> SuccessResponse[UserSummary]:
    return SuccessResponse(data=to_user_summary(current_user), message="Authenticated user retrieved")
