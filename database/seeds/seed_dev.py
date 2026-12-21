"""Idempotent development seed script for ReverseMenu Phase 01."""

import logging
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.admin.models import AuditLog
from backend.authentication.models import Role, User
from backend.core.config import get_settings
from backend.core.constants import AvailabilityStatus, RoleName, VerificationStatus
from backend.core.database import session_scope
from backend.core.models import Campus, CollectionPoint
from backend.core.security import hash_password
from backend.deliveries.models import DeliveryPartnerProfile
from backend.restaurants.models import RestaurantProfile
from backend.students.models import StudentProfile


logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
logger = logging.getLogger("reversemenu.seed")


ROLE_DEFINITIONS = [
    (RoleName.STUDENT.value, "College/hostel student creating meal demands and joining offers"),
    (RoleName.RESTAURANT.value, "Restaurant partner responding to campus demand with tiered offers"),
    (RoleName.DELIVERY.value, "Delivery partner fulfilling consolidated campus meal batches"),
    (RoleName.ADMIN.value, "Platform administrator monitoring operations and integrations"),
]

COLLECTION_POINTS = [
    ("Hostel Gate", "Primary hostel entrance pickup point for dinner and lunch batches"),
    ("Main Gate", "MITAOE main entrance security gate collection point"),
    ("Campus Collection Point", "Central campus quad pickup counter"),
]


def _get_or_create_role(db: Session, name: str, description: str) -> Role:
    role = db.scalar(select(Role).where(Role.name == name))
    if role is None:
        role = Role(name=name, description=description)
        db.add(role)
        db.flush()
    return role


def _get_or_create_campus(db: Session) -> Campus:
    campus = db.scalar(select(Campus).where(Campus.name == "MIT Academy of Engineering"))
    if campus is None:
        campus = Campus(
            name="MIT Academy of Engineering",
            address="Dehu Phata, Alandi (D)",
            city="Alandi, Pune",
            state="Maharashtra",
            postal_code="412105",
            latitude=18.675400,
            longitude=73.892500,
            is_active=True,
            is_demo=True,
        )
        db.add(campus)
        db.flush()
    return campus


def _get_or_create_collection_point(db: Session, campus_id: int, name: str, description: str) -> CollectionPoint:
    cp = db.scalar(
        select(CollectionPoint).where(
            CollectionPoint.campus_id == campus_id,
            CollectionPoint.name == name,
        )
    )
    if cp is None:
        cp = CollectionPoint(
            campus_id=campus_id,
            name=name,
            description=description,
            is_active=True,
            is_demo=True,
        )
        db.add(cp)
        db.flush()
    return cp


def _get_or_create_demo_user(
    db: Session,
    email: str,
    full_name: str,
    password: str,
    role: Role,
    phone_number: str | None = None,
) -> tuple[User, bool]:
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        return user, False

    user = User(
        full_name=full_name,
        email=email,
        phone_number=phone_number,
        password_hash=hash_password(password),
        role_id=role.id,
        is_active=True,
        is_verified=True,
        is_demo=True,
    )
    db.add(user)
    db.flush()
    return user, True


def run_seed(db: Session) -> dict[str, int]:
    """Seed roles, demo campus, collection points, and demo accounts idempotently."""
    settings = get_settings()

    if settings.APP_ENV == "production" or not settings.DEMO_ACCOUNTS_ENABLED:
        raise RuntimeError("Demo seed script cannot run when APP_ENV=production or DEMO_ACCOUNTS_ENABLED=false.")

    created_counts = {"roles": 0, "users": 0, "collection_points": 0}

    roles: dict[str, Role] = {}
    for role_name, role_desc in ROLE_DEFINITIONS:
        existing = db.scalar(select(Role).where(Role.name == role_name))
        if existing is None:
            created_counts["roles"] += 1
        roles[role_name] = _get_or_create_role(db, role_name, role_desc)

    campus = _get_or_create_campus(db)

    collection_points: dict[str, CollectionPoint] = {}
    for cp_name, cp_desc in COLLECTION_POINTS:
        existing_cp = db.scalar(
            select(CollectionPoint).where(
                CollectionPoint.campus_id == campus.id,
                CollectionPoint.name == cp_name,
            )
        )
        if existing_cp is None:
            created_counts["collection_points"] += 1
        collection_points[cp_name] = _get_or_create_collection_point(db, campus.id, cp_name, cp_desc)

    # 1. Student demo account
    student_user, student_created = _get_or_create_demo_user(
        db=db,
        email="student@example.test",
        full_name="Harsh",
        password=settings.DEMO_STUDENT_PASSWORD,
        role=roles[RoleName.STUDENT.value],
        phone_number="+91-9000000001",
    )
    if student_created:
        created_counts["users"] += 1

    if db.scalar(select(StudentProfile).where(StudentProfile.user_id == student_user.id)) is None:
        db.add(
            StudentProfile(
                user_id=student_user.id,
                campus_id=campus.id,
                preferred_collection_point_id=collection_points["Hostel Gate"].id,
                dietary_preference="Vegetarian",
                monthly_budget_paise=100000,  # INR 1000
                preferred_meal_budget_paise=8500,  # INR 85
                verification_status=VerificationStatus.VERIFIED.value,
                is_demo=True,
            )
        )

    # 2. Restaurant demo account
    restaurant_user, restaurant_created = _get_or_create_demo_user(
        db=db,
        email="restaurant@example.test",
        full_name="Demo Kitchen A Owner",
        password=settings.DEMO_RESTAURANT_PASSWORD,
        role=roles[RoleName.RESTAURANT.value],
        phone_number="+91-9000000002",
    )
    if restaurant_created:
        created_counts["users"] += 1

    if db.scalar(select(RestaurantProfile).where(RestaurantProfile.user_id == restaurant_user.id)) is None:
        db.add(
            RestaurantProfile(
                user_id=restaurant_user.id,
                restaurant_name="Demo Kitchen A",
                address="Alandi Road, Near MITAOE Campus, Pune 412105",
                cuisine_type="North Indian",
                maximum_capacity=60,
                verification_status=VerificationStatus.VERIFIED.value,
                is_available=True,
                is_demo=True,
            )
        )

    # 3. Delivery partner demo account
    delivery_user, delivery_created = _get_or_create_demo_user(
        db=db,
        email="delivery@example.test",
        full_name="Demo Rider",
        password=settings.DEMO_DELIVERY_PASSWORD,
        role=roles[RoleName.DELIVERY.value],
        phone_number="+91-9000000003",
    )
    if delivery_created:
        created_counts["users"] += 1

    if db.scalar(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == delivery_user.id)) is None:
        db.add(
            DeliveryPartnerProfile(
                user_id=delivery_user.id,
                vehicle_type="Two-wheeler",
                maximum_meal_capacity=settings.DEMO_DELIVERY_CAPACITY,
                availability_status=AvailabilityStatus.AVAILABLE.value,
                verification_status=VerificationStatus.VERIFIED.value,
                is_demo=True,
            )
        )

    # 4. Admin demo account
    admin_user, admin_created = _get_or_create_demo_user(
        db=db,
        email="admin@example.test",
        full_name="ReverseMenu Admin",
        password=settings.DEMO_ADMIN_PASSWORD,
        role=roles[RoleName.ADMIN.value],
        phone_number="+91-9000000004",
    )
    if admin_created:
        created_counts["users"] += 1

    if any(created_counts.values()):
        db.add(
            AuditLog(
                actor_user_id=admin_user.id,
                action="SEED_INITIALIZED",
                entity_type="system",
                entity_id="phase_01",
                event_metadata={"created": created_counts, "is_demo": True},
            )
        )

    db.flush()
    return created_counts


def main() -> int:
    try:
        with session_scope() as db:
            counts = run_seed(db)
            logger.info("Seed completed successfully (newly created: %s)", counts)
        return 0
    except Exception as exc:
        logger.error("Seed failed: %s", exc)
        return 1


if __name__ == "__main__":
    sys.exit(main())
