"""Restaurant profile endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles
from backend.core.exceptions import NotFoundError
from backend.core.schemas import SuccessResponse
from backend.restaurants.models import RestaurantProfile


router = APIRouter(prefix="/restaurants", tags=["Restaurants"])


class RestaurantProfileData(BaseModel):
    id: int
    user_id: int
    owner_name: str
    email: str
    restaurant_name: str
    address: str
    cuisine_type: str
    maximum_capacity: int
    verification_status: str
    is_available: bool
    is_demo: bool


@router.get("/me", response_model=SuccessResponse[RestaurantProfileData])
def get_my_restaurant_profile(
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[RestaurantProfileData]:
    profile = db.scalar(select(RestaurantProfile).where(RestaurantProfile.user_id == current_user.id))
    if profile is None:
        raise NotFoundError("Restaurant profile not found")

    return SuccessResponse(
        data=RestaurantProfileData(
            id=profile.id,
            user_id=current_user.id,
            owner_name=current_user.full_name,
            email=current_user.email,
            restaurant_name=profile.restaurant_name,
            address=profile.address,
            cuisine_type=profile.cuisine_type,
            maximum_capacity=profile.maximum_capacity,
            verification_status=profile.verification_status,
            is_available=profile.is_available,
            is_demo=profile.is_demo,
        ),
        message="Restaurant profile retrieved",
    )
