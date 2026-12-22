"""Restaurant partner profile, campus demand inbox, and profitability endpoints."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.schemas import SuccessResponse
from backend.restaurants.schemas import (
    AnonymizedDemandCluster,
    ProfitabilityRequest,
    ProfitabilityResult,
    RestaurantProfileData,
    RestaurantProfileUpdateRequest,
)
from backend.restaurants.service import (
    calculate_profitability,
    get_my_restaurant_data,
    list_anonymized_campus_demands,
    update_my_restaurant_profile,
)


router = APIRouter(prefix="/restaurants", tags=["Restaurants"])


@router.get("/me", response_model=SuccessResponse[RestaurantProfileData])
def get_my_restaurant_profile(
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[RestaurantProfileData]:
    return SuccessResponse(
        data=get_my_restaurant_data(db, current_user),
        message="Restaurant profile retrieved",
    )


@router.patch(
    "/me",
    response_model=SuccessResponse[RestaurantProfileData],
    dependencies=[Depends(verify_csrf)],
)
def patch_my_restaurant_profile(
    payload: RestaurantProfileUpdateRequest,
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[RestaurantProfileData]:
    return SuccessResponse(
        data=update_my_restaurant_profile(db, current_user, payload),
        message="Restaurant profile updated",
    )


@router.get("/demands", response_model=SuccessResponse[list[AnonymizedDemandCluster]])
def get_campus_demand_inbox(
    db: Session = Depends(get_db),
    dietary_tag: str | None = Query(default=None),
    _current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
) -> SuccessResponse[list[AnonymizedDemandCluster]]:
    from backend.demands.router import inbox

    return SuccessResponse(
        data=inbox(db, dietary_tag, _current_user.is_demo)
        + list_anonymized_campus_demands(dietary_tag=dietary_tag),
        message="Anonymized campus demand inbox retrieved",
    )


@router.post("/profitability/calculate", response_model=SuccessResponse[ProfitabilityResult])
def compute_profitability(
    payload: ProfitabilityRequest,
    _current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
) -> SuccessResponse[ProfitabilityResult]:
    return SuccessResponse(
        data=calculate_profitability(payload),
        message="Contribution margin calculated",
    )
