"""Database repository for users, sessions, and auth audit logs."""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession

from backend.admin.models import AuditLog
from backend.authentication.models import Session as AuthSession, User


def get_user_by_email(db: DbSession, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower().strip()))


def get_active_session_by_token_hash(db: DbSession, token_hash: str) -> AuthSession | None:
    return db.scalar(
        select(AuthSession).where(
            AuthSession.hashed_session_token == token_hash,
            AuthSession.revoked_at.is_(None),
        )
    )


def create_session(
    db: DbSession,
    user_id: int,
    hashed_token: str,
    expires_at: datetime,
    ip_address: str | None,
    user_agent: str | None,
) -> AuthSession:
    now = datetime.now(timezone.utc)
    session = AuthSession(
        user_id=user_id,
        hashed_session_token=hashed_token,
        created_at=now,
        expires_at=expires_at,
        last_activity_at=now,
        ip_address=ip_address,
        user_agent=user_agent[:512] if user_agent else None,
    )
    db.add(session)
    db.flush()
    return session


def revoke_session(db: DbSession, session: AuthSession) -> None:
    if session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.flush()


def record_audit_event(
    db: DbSession,
    actor_user_id: int | None,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_user_id=actor_user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            event_metadata=metadata,
        )
    )
    db.flush()
