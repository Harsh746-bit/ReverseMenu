"""Authentication business logic: login, session validation, rotation, and logout."""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session as DbSession

from backend.authentication.models import Session as AuthSession, User
from backend.authentication.repository import (
    create_session,
    get_active_session_by_token_hash,
    get_user_by_email,
    record_audit_event,
    revoke_session,
)
from backend.authentication.schemas import UserSummary
from backend.core.config import get_settings
from backend.core.exceptions import AuthenticationError, RateLimitError
from backend.core.security import (
    auth_rate_limiter,
    generate_csrf_token,
    generate_session_token,
    hash_password,
    hash_session_token,
    needs_rehash,
    verify_password,
)


def to_user_summary(user: User) -> UserSummary:
    return UserSummary(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone_number=user.phone_number,
        role=user.role.name,
        is_active=user.is_active,
        is_verified=user.is_verified,
        is_demo=user.is_demo,
        last_login_at=user.last_login_at,
    )


def authenticate_and_create_session(
    db: DbSession,
    email: str,
    password: str,
    client_ip: str | None,
    user_agent: str | None,
    existing_raw_token: str | None = None,
) -> tuple[User, str, str, datetime]:
    """Authenticate user credentials, rotate any prior session, and issue a new session."""
    settings = get_settings()
    rate_key = f"login:{client_ip or 'unknown'}:{email.lower().strip()}"
    if not auth_rate_limiter.check_and_record(
        key=rate_key,
        max_attempts=settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS,
        window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
    ):
        raise RateLimitError("Too many login attempts. Please wait a minute and try again.")

    user = get_user_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        record_audit_event(
            db,
            actor_user_id=user.id if user else None,
            action="AUTH_LOGIN_FAILED",
            entity_type="user",
            entity_id=str(user.id) if user else None,
            metadata={"email": email.lower().strip(), "ip": client_ip},
        )
        db.commit()
        raise AuthenticationError("Invalid email or password", code="INVALID_CREDENTIALS")

    if not user.is_active or (user.is_demo and not get_settings().DEMO_ACCOUNTS_ENABLED):
        raise AuthenticationError("Account is disabled", code="ACCOUNT_DISABLED")

    # Upgrade password hash parameters transparently if needed
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    # Rotate any prior session token presented by the client
    if existing_raw_token:
        prior_session = get_active_session_by_token_hash(db, hash_session_token(existing_raw_token))
        if prior_session is not None:
            revoke_session(db, prior_session)

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.SESSION_EXPIRE_MINUTES)
    raw_token = generate_session_token()
    csrf_token = generate_csrf_token()

    create_session(
        db=db,
        user_id=user.id,
        hashed_token=hash_session_token(raw_token),
        expires_at=expires_at,
        ip_address=client_ip,
        user_agent=user_agent,
    )

    user.last_login_at = now
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="AUTH_LOGIN_SUCCESS",
        entity_type="user",
        entity_id=str(user.id),
        metadata={"role": user.role.name, "ip": client_ip},
    )
    db.commit()
    db.refresh(user)
    return user, raw_token, csrf_token, expires_at


def validate_session_token(db: DbSession, raw_token: str | None) -> tuple[User, AuthSession]:
    """Validate opaque session token against DB, expiration, and idle timeout."""
    if not raw_token:
        raise AuthenticationError("Authentication required")

    session = get_active_session_by_token_hash(db, hash_session_token(raw_token))
    if session is None:
        raise AuthenticationError("Session is invalid or has been revoked", code="SESSION_INVALID")

    now = datetime.now(timezone.utc)
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    last_activity = session.last_activity_at
    if last_activity.tzinfo is None:
        last_activity = last_activity.replace(tzinfo=timezone.utc)

    settings = get_settings()
    idle_deadline = last_activity + timedelta(minutes=settings.SESSION_IDLE_TIMEOUT_MINUTES)

    if now >= expires_at or now >= idle_deadline:
        revoke_session(db, session)
        db.commit()
        raise AuthenticationError("Session has expired. Please sign in again.", code="SESSION_EXPIRED")

    if not session.user.is_active or (session.user.is_demo and not settings.DEMO_ACCOUNTS_ENABLED):
        revoke_session(db, session)
        db.commit()
        raise AuthenticationError("Account is disabled", code="ACCOUNT_DISABLED")

    session.last_activity_at = now
    db.commit()
    return session.user, session


def logout_session(db: DbSession, raw_token: str | None) -> None:
    """Revoke active session if present."""
    if not raw_token:
        return
    session = get_active_session_by_token_hash(db, hash_session_token(raw_token))
    if session is not None:
        revoke_session(db, session)
        record_audit_event(
            db,
            actor_user_id=session.user_id,
            action="AUTH_LOGOUT",
            entity_type="session",
            entity_id=str(session.id),
        )
        db.commit()
