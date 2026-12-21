"""Student profile endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles
from backend.core.exceptions import NotFoundError
from backend.core.schemas import SuccessResponse
from backend.students.models import StudentProfile


router = APIRouter(prefix="/students", tags=["Students"])


class StudentProfileData(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    campus_id: int
    campus_name: str
    preferred_collection_point_id: int | None = None
    preferred_collection_point_name: str | None = None
    dietary_preference: str
    monthly_budget_paise: int
    preferred_meal_budget_paise: int
    verification_status: str
    is_demo: bool


@router.get("/me", response_model=SuccessResponse[StudentProfileData])
def get_my_student_profile(
    current_user: User = Depends(require_roles(RoleName.STUDENT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[StudentProfileData]:
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == current_user.id))
    if profile is None:
        raise NotFoundError("Student profile not found")

    return SuccessResponse(
        data=StudentProfileData(
            id=profile.id,
            user_id=current_user.id,
            full_name=current_user.full_name,
            email=current_user.email,
            campus_id=profile.campus_id,
            campus_name=profile.campus.name,
            preferred_collection_point_id=profile.preferred_collection_point_id,
            preferred_collection_point_name=(
                profile.preferred_collection_point.name if profile.preferred_collection_point else None
            ),
            dietary_preference=profile.dietary_preference,
            monthly_budget_paise=profile.monthly_budget_paise,
            preferred_meal_budget_paise=profile.preferred_meal_budget_paise,
            verification_status=profile.verification_status,
            is_demo=profile.is_demo,
        ),
        message="Student profile retrieved",
    )
