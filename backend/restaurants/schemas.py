"""Pydantic schemas for restaurant profile, demand inbox, and profitability calculator."""

from pydantic import BaseModel, Field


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


class RestaurantProfileUpdateRequest(BaseModel):
    restaurant_name: str | None = Field(default=None, min_length=2, max_length=200)
    address: str | None = Field(default=None, min_length=5, max_length=500)
    cuisine_type: str | None = Field(default=None, min_length=2, max_length=100)
    maximum_capacity: int | None = Field(default=None, ge=1, le=5000)
    is_available: bool | None = None


class AnonymizedDemandCluster(BaseModel):
    demand_cluster_id: int
    campus_name: str
    collection_point_name: str
    meal_title: str
    dietary_tag: str
    meal_window: str = "Dinner"
    participant_count: int
    requested_quantity: int = 0
    target_window: str
    delivery_slot_label: str = ""
    min_budget_paise: int = 0
    max_budget_paise: int = 0
    suggested_budget_band_paise: str
    components: list[dict] = []
    delivery_start: str | None = None
    delivery_end: str | None = None
    required_items: list[str] = []
    closes_at: str = ""
    is_demo: bool = True


class ProfitabilityRequest(BaseModel):
    payout_per_meal_paise: int = Field(gt=0)
    variable_cost_per_meal_paise: int = Field(ge=0)
    batch_quantity: int = Field(ge=1, le=5000)


class ProfitabilityResult(BaseModel):
    payout_per_meal_paise: int
    variable_cost_per_meal_paise: int
    contribution_per_meal_paise: int
    total_contribution_paise: int
    margin_percent: float
    is_profitable: bool
