"""Offer creation, listing, editing, and kitchen preparation routes."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.schemas import SuccessResponse
from backend.offers.schemas import (
    KitchenBatchOut,
    KitchenBatchStatusUpdate,
    OfferCreateRequest,
    OfferOut,
    OfferUpdateRequest,
)
from backend.offers.service import (
    create_offer,
    get_offer_detail,
    list_my_kitchen_batches,
    list_ranked_offers,
    update_kitchen_batch_status,
    update_offer,
)


router = APIRouter(prefix="/offers", tags=["Offers"])
kitchen_router = APIRouter(prefix="/kitchen", tags=["Kitchen"])


@router.post(
    "",
    response_model=SuccessResponse[OfferOut],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_csrf)],
)
def create_restaurant_offer(
    payload: OfferCreateRequest,
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[OfferOut]:
    return SuccessResponse(data=create_offer(db, current_user, payload), message="Offer created")


@router.get("", response_model=SuccessResponse[list[OfferOut]])
def get_offers(
    demand_id: int | None = Query(default=None, ge=1),
    campus_id: int | None = Query(default=None, ge=1),
    mine_only: bool = Query(default=False),
    current_user: User = Depends(require_roles(RoleName.STUDENT, RoleName.RESTAURANT, RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> SuccessResponse[list[OfferOut]]:
    mine_user = current_user if (mine_only and current_user.role.name == RoleName.RESTAURANT.value) else None
    return SuccessResponse(
        data=list_ranked_offers(db, demand_id=demand_id, campus_id=campus_id, mine_only_user=mine_user),
        message="Offers retrieved",
    )


@router.get("/{offer_id}", response_model=SuccessResponse[OfferOut])
def get_offer(
    offer_id: int,
    _current_user: User = Depends(require_roles(RoleName.STUDENT, RoleName.RESTAURANT, RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> SuccessResponse[OfferOut]:
    return SuccessResponse(data=get_offer_detail(db, offer_id), message="Offer retrieved")


@router.patch(
    "/{offer_id}",
    response_model=SuccessResponse[OfferOut],
    dependencies=[Depends(verify_csrf)],
)
def patch_offer(
    offer_id: int,
    payload: OfferUpdateRequest,
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[OfferOut]:
    return SuccessResponse(data=update_offer(db, current_user, offer_id, payload), message="Offer updated")


@kitchen_router.get("/batches", response_model=SuccessResponse[list[KitchenBatchOut]])
def get_kitchen_batches(
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[list[KitchenBatchOut]]:
    return SuccessResponse(
        data=list_my_kitchen_batches(db, current_user),
        message="Kitchen batches retrieved",
    )


@kitchen_router.patch(
    "/{batch_id}/status",
    response_model=SuccessResponse[KitchenBatchOut],
    dependencies=[Depends(verify_csrf)],
)
def patch_kitchen_status(
    batch_id: int,
    payload: KitchenBatchStatusUpdate,
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[KitchenBatchOut]:
    return SuccessResponse(
        data=update_kitchen_batch_status(db, current_user, batch_id, payload),
        message="Kitchen batch status updated",
    )
