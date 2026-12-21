"""Delivery partner profile endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles
from backend.core.exceptions import NotFoundError
from backend.core.schemas import SuccessResponse
from backend.deliveries.models import DeliveryPartnerProfile


router = APIRouter(prefix="/deliveries", tags=["Deliveries"])


class DeliveryProfileData(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    vehicle_type: str
    maximum_meal_capacity: int
    availability_status: str
    verification_status: str
    is_demo: bool


@router.get("/me", response_model=SuccessResponse[DeliveryProfileData])
def get_my_delivery_profile(
    current_user: User = Depends(require_roles(RoleName.DELIVERY)),
    db: Session = Depends(get_db),
) -> SuccessResponse[DeliveryProfileData]:
    profile = db.scalar(
        select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == current_user.id)
    )
    if profile is None:
        raise NotFoundError("Delivery partner profile not found")

    return SuccessResponse(
        data=DeliveryProfileData(
            id=profile.id,
            user_id=current_user.id,
            full_name=current_user.full_name,
            email=current_user.email,
            vehicle_type=profile.vehicle_type,
            maximum_meal_capacity=profile.maximum_meal_capacity,
            availability_status=profile.availability_status,
            verification_status=profile.verification_status,
            is_demo=profile.is_demo,
        ),
        message="Delivery partner profile retrieved",
    )
