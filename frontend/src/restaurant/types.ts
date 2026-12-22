export interface RestaurantProfileUpdatePayload {
  restaurant_name?: string;
  address?: string;
  cuisine_type?: string;
  maximum_capacity?: number;
  is_available?: boolean;
}

export interface AnonymizedDemandCluster {
  demand_cluster_id: number;
  campus_name: string;
  collection_point_name: string;
  meal_title: string;
  dietary_tag: string;
  meal_window: string;
  participant_count: number;
  requested_quantity: number;
  target_window: string;
  delivery_slot_label: string;
  min_budget_paise: number;
  max_budget_paise: number;
  suggested_budget_band_paise: string;
  components?:OfferItemInput[];delivery_start?:string;delivery_end?:string;
  required_items: string[];
  closes_at: string;
  is_demo: boolean;
}

export interface OfferItemInput {
  item_name: string;
  quantity_per_meal: number;
  unit: string;
}

export interface OfferItemOut extends OfferItemInput {
  id: number;
}

export interface PriceTierInput {
  minimum_quantity: number;
  unit_price_paise: number;
}

export interface PriceTierOut extends PriceTierInput {
  id: number;
}

export interface OfferCreatePayload {
  collection_point_id?:number;
  delivery_start?:string;
  delivery_end?:string;
  campus_id: number;
  demand_cluster_id?: number | null;
  title: string;
  description: string;
  dietary_tag: string;
  reference_price_paise: number;
  maximum_capacity: number;
  minimum_quantity: number;
  prep_time_minutes: number;
  closes_at: string;
  items: OfferItemInput[];
  tiers: PriceTierInput[];
}

export interface OfferUpdatePayload {
  title?: string;
  description?: string;
  maximum_capacity?: number;
  prep_time_minutes?: number;
  closes_at?: string;
  status?: "DRAFT" | "OPEN" | "CANCELLED";
  tiers?: PriceTierInput[];
}

export interface OfferOut {
  id: number;
  restaurant_profile_id: number;
  restaurant_name: string;
  campus_id: number;
  demand_cluster_id: number | null;
  title: string;
  description: string;
  dietary_tag: string;
  reference_price_paise: number;
  maximum_capacity: number;
  minimum_quantity: number;
  prep_time_minutes: number;
  closes_at: string;
  status: string;
  version: number;
  is_demo: boolean;
  ranking_score: number;
  is_demo_rating: boolean;
  items: OfferItemOut[];
  tiers: PriceTierOut[];
  created_at: string;
  updated_at: string;
}

export type KitchenStatusValue = "PENDING" | "PREPARING" | "READY_FOR_PICKUP" | "HANDED_OVER";

export interface KitchenPrepItem {
  item_name: string;
  quantity_per_meal: number;
  total_required: number;
  unit: string;
}

export interface KitchenBatchOut {
  payout_paise?:number|null;contribution_paise?:number|null;gross_paise?:number|null;
  id: number;
  offer_id: number;
  offer_title: string;
  offer_status: string;
  is_confirmed: boolean;
  restaurant_profile_id: number;
  locked_quantity: number;
  status: KitchenStatusValue;
  notes: string | null;
  prep_breakdown: KitchenPrepItem[];
  updated_at: string;
}

export interface ProfitabilityRequest {
  payout_per_meal_paise: number;
  variable_cost_per_meal_paise: number;
  batch_quantity: number;
}

export interface ProfitabilityResult {
  payout_per_meal_paise: number;
  variable_cost_per_meal_paise: number;
  contribution_per_meal_paise: number;
  total_contribution_paise: number;
  margin_percent: number;
  is_profitable: boolean;
}

export interface ForecastPoint {
  forecast_date: string;
  meal_window: string;
  predicted_meals: number;
  historical_avg_meals: number;
  confidence_score: number | null;
  is_demo: boolean;
}

export interface ForecastSummaryData {
  restaurant_name: string;
  campus_name: string;
  is_demo: boolean;
  points: ForecastPoint[];
  benchmark?: {selected:string;test:Record<string,{mae:number;wape:number}>} | null;
}

export interface RestaurantNotificationItem {
  id: string;
  title: string;
  description: string;
  category: "closing_soon" | "capacity_warning" | "offer_published" | "kitchen_update" | "saved_expiry";
  is_simulated: boolean;
  is_read: boolean;
  created_at: string;
}
