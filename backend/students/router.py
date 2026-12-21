"""Student profile endpoints."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.authentication.models import Role, User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.exceptions import NotFoundError
from backend.core.models import Campus, CollectionPoint
from backend.core.schemas import SuccessResponse
from backend.core.security import hash_password
from backend.pricing.service import check
from backend.students.models import StudentProfile

router = APIRouter(prefix="/students", tags=["Students"])


class StudentProfileData(BaseModel):
    id: int
    user_id: int
    full_name: str
    hostel: str
    restrictions: str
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
            hostel=profile.hostel,
            restrictions=profile.restrictions,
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


class Preferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: str = Field(min_length=2, max_length=150)
    campus_id: int
    preferred_collection_point_id: int
    hostel: str = Field(max_length=100)
    restrictions: str = Field(max_length=240)
    dietary_preference: str = Field(pattern="^(Vegetarian|Non-Vegetarian|Vegan|Jain|Eggetarian)$")
    monthly_budget_paise: int = Field(ge=0, le=100000000)
    preferred_meal_budget_paise: int = Field(gt=0, le=10000000)


class Registration(Preferences):
    email: str = Field(max_length=250, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=8, max_length=72)


def save(db, user, p, profile):
    from backend.core.config import get_settings

    campus = db.get(Campus, p.campus_id)
    point = db.get(CollectionPoint, p.preferred_collection_point_id)
    check(
        campus and campus.is_active and point and point.is_active and point.campus_id == campus.id,
        "Choose an active campus and pickup point.",
    )
    check(not campus.is_demo or get_settings().DEMO_ACCOUNTS_ENABLED, "Demo campus unavailable.")
    check(len(p.full_name.strip()) >= 2, "Enter your full name.")
    if profile is None:
        user.is_demo = campus.is_demo
        db.add(user)
        db.flush()
        profile = StudentProfile(user_id=user.id, is_demo=user.is_demo)
        db.add(profile)
    else:
        check(campus.is_demo == user.is_demo, "Choose a compatible campus.")
    user.full_name = p.full_name.strip()
    for k, v in p.model_dump(exclude={"full_name", "email", "password"}).items():
        setattr(profile, k, v)
    db.commit()
    return SuccessResponse(data={"saved": True})


@router.post("/register", dependencies=[Depends(verify_csrf)])
def register(p: Registration, db=Depends(get_db)):
    check(len(p.password.encode()) <= 72, "Use up to 72 password bytes.")
    role = db.scalar(select(Role).filter_by(name=RoleName.STUDENT.value))
    check(role, "Student registration is unavailable.")
    user = User(
        email=p.email.lower(), role_id=role.id, full_name=p.full_name, password_hash=hash_password(p.password)
    )
    try:
        return save(db, user, p, None)
    except IntegrityError:
        db.rollback()
        check(False, "Unable to register. Check the email or sign in.")


@router.patch("/me", dependencies=[Depends(verify_csrf)])
def update(p: Preferences, user=Depends(require_roles(RoleName.STUDENT)), db=Depends(get_db)):
    profile = db.scalar(select(StudentProfile).filter_by(user_id=user.id))
    check(profile, "Missing student profile.")
    return save(db, user, p, profile)
