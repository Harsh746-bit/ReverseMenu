"""Admin overview and system diagnostics endpoints."""

from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.admin.models import AuditLog
from backend.authentication.models import Role, User
from backend.core.config import get_settings
from backend.core.constants import RoleName
from backend.core.database import check_database_health
from backend.core.dependencies import get_db, require_roles
from backend.core.models import Campus, CollectionPoint
from backend.core.schemas import SuccessResponse
from backend.integrations.mcp.adapter import get_mcp_adapter


router = APIRouter(prefix="/admin", tags=["Admin"])


class AuditLogItem(BaseModel):
    id: int
    actor_email: str | None = None
    action: str
    entity_type: str
    entity_id: str | None = None
    metadata: dict[str, Any] | None = None
    created_at: datetime


class AdminOverviewData(BaseModel):
    total_users: int
    student_count: int
    restaurant_count: int
    delivery_partner_count: int
    admin_count: int
    campus_count: int
    collection_point_count: int
    database_connected: bool
    backend_health: str
    mcp_mode: str
    mcp_status: str
    demo_accounts_enabled: bool
    recent_audit_logs: list[AuditLogItem]


@router.get("/overview", response_model=SuccessResponse[AdminOverviewData])
def get_admin_overview(
    _admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> SuccessResponse[AdminOverviewData]:
    settings = get_settings()

    total_users = db.scalar(select(func.count(User.id))) or 0

    role_counts_rows = db.execute(
        select(Role.name, func.count(User.id))
        .join(User, User.role_id == Role.id, isouter=True)
        .group_by(Role.name)
    ).all()
    role_counts = {name: count for name, count in role_counts_rows}

    campus_count = db.scalar(select(func.count(Campus.id))) or 0
    collection_point_count = db.scalar(select(func.count(CollectionPoint.id))) or 0
    db_connected = check_database_health(db)

    mcp_health = get_mcp_adapter().get_status()

    logs = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(10)).all()
    audit_items = [
        AuditLogItem(
            id=log.id,
            actor_email=log.actor_user.email if log.actor_user else None,
            action=log.action,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            metadata=log.event_metadata,
            created_at=log.created_at,
        )
        for log in logs
    ]

    return SuccessResponse(
        data=AdminOverviewData(
            total_users=total_users,
            student_count=role_counts.get(RoleName.STUDENT.value, 0),
            restaurant_count=role_counts.get(RoleName.RESTAURANT.value, 0),
            delivery_partner_count=role_counts.get(RoleName.DELIVERY.value, 0),
            admin_count=role_counts.get(RoleName.ADMIN.value, 0),
            campus_count=campus_count,
            collection_point_count=collection_point_count,
            database_connected=db_connected,
            backend_health="healthy" if db_connected else "degraded",
            mcp_mode=mcp_health.mode,
            mcp_status=mcp_health.status,
            demo_accounts_enabled=settings.DEMO_ACCOUNTS_ENABLED,
            recent_audit_logs=audit_items,
        ),
        message="Admin overview retrieved",
    )
