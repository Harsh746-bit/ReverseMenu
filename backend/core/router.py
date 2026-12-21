"""System health, database health, campus, and collection point endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.core.config import get_settings
from backend.core.database import check_database_health, get_db
from backend.core.models import Campus, CollectionPoint
from backend.core.schemas import SuccessResponse


router = APIRouter(tags=["System & Campuses"])


class HealthData(BaseModel):
    status: str
    app_name: str
    environment: str
    version: str
    timestamp: datetime


class DatabaseHealthData(BaseModel):
    status: str
    connected: bool
    timestamp: datetime


class CampusItem(BaseModel):
    id: int
    name: str
    address: str
    city: str
    state: str
    postal_code: str
    is_active: bool
    is_demo: bool


class CollectionPointItem(BaseModel):
    id: int
    campus_id: int
    name: str
    description: str | None = None
    is_active: bool
    is_demo: bool


@router.get("/health", response_model=SuccessResponse[HealthData])
def health_check() -> SuccessResponse[HealthData]:
    settings = get_settings()
    return SuccessResponse(
        data=HealthData(
            status="healthy",
            app_name=settings.APP_NAME,
            environment=settings.APP_ENV,
            version=settings.APP_VERSION,
            timestamp=datetime.now(timezone.utc),
        ),
        message="Service is healthy",
    )


@router.get("/health/database", response_model=SuccessResponse[DatabaseHealthData])
def database_health_check(db: Session = Depends(get_db)) -> SuccessResponse[DatabaseHealthData] | JSONResponse:
    connected = check_database_health(db)
    payload = DatabaseHealthData(
        status="connected" if connected else "disconnected",
        connected=connected,
        timestamp=datetime.now(timezone.utc),
    )
    if not connected:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "success": False,
                "error": {
                    "code": "DATABASE_UNAVAILABLE",
                    "message": "PostgreSQL connection check failed",
                    "details": [],
                },
            },
        )
    return SuccessResponse(data=payload, message="Database connection is healthy")


@router.get("/campuses", response_model=SuccessResponse[list[CampusItem]])
def list_campuses(db: Session = Depends(get_db)) -> SuccessResponse[list[CampusItem]]:
    campuses = db.scalars(select(Campus).where(Campus.is_active.is_(True)).order_by(Campus.name)).all()
    items = [
        CampusItem(
            id=c.id,
            name=c.name,
            address=c.address,
            city=c.city,
            state=c.state,
            postal_code=c.postal_code,
            is_active=c.is_active,
            is_demo=c.is_demo,
        )
        for c in campuses
    ]
    return SuccessResponse(data=items, message="Campuses retrieved")


@router.get("/collection-points", response_model=SuccessResponse[list[CollectionPointItem]])
def list_collection_points(
    campus_id: int | None = Query(default=None, ge=1),
    db: Session = Depends(get_db),
) -> SuccessResponse[list[CollectionPointItem]]:
    stmt = select(CollectionPoint).where(CollectionPoint.is_active.is_(True))
    if campus_id is not None:
        stmt = stmt.where(CollectionPoint.campus_id == campus_id)
    points = db.scalars(stmt.order_by(CollectionPoint.id)).all()
    items = [
        CollectionPointItem(
            id=cp.id,
            campus_id=cp.campus_id,
            name=cp.name,
            description=cp.description,
            is_active=cp.is_active,
            is_demo=cp.is_demo,
        )
        for cp in points
    ]
    return SuccessResponse(data=items, message="Collection points retrieved")
