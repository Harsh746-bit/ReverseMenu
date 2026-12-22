from fastapi import APIRouter, Depends
from backend.core.dependencies import get_db, require_roles
from backend.core.constants import RoleName as Role
from backend.core.schemas import SuccessResponse
from backend.pricing.service import locked, snapshot

router = APIRouter(tags=["Pricing"])


@router.get("/pricing/{offer_id}")
def pricing(
    offer_id: int, db=Depends(get_db), user=Depends(require_roles(Role.STUDENT, Role.RESTAURANT, Role.ADMIN))
):
    result = snapshot(db, locked(db, offer_id))
    db.commit()
    return SuccessResponse(data=result)
