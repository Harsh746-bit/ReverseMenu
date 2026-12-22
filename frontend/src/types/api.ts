export type UserRole = "STUDENT" | "RESTAURANT" | "DELIVERY" | "ADMIN";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
  type?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details: ApiErrorDetail[];
  };
}

export interface UserSummary {
  id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  is_demo: boolean;
  last_login_at: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  user: UserSummary;
  csrf_token: string;
}

export interface CampusItem {
  id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  is_active: boolean;
  is_demo: boolean;
}

export interface CollectionPointItem {
  id: number;
  campus_id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  is_demo: boolean;
}

export interface StudentProfileData {
  hostel?:string; restrictions?:string;
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  campus_id: number;
  campus_name: string;
  preferred_collection_point_id: number | null;
  preferred_collection_point_name: string | null;
  dietary_preference: string;
  monthly_budget_paise: number;
  preferred_meal_budget_paise: number;
  verification_status: string;
  is_demo: boolean;
}

export interface RestaurantProfileData {
  id: number;
  user_id: number;
  owner_name: string;
  email: string;
  restaurant_name: string;
  address: string;
  cuisine_type: string;
  maximum_capacity: number;
  verification_status: string;
  is_available: boolean;
  is_demo: boolean;
}

export interface DeliveryProfileData {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  vehicle_type: string;
  maximum_meal_capacity: number;
  availability_status: string;
  verification_status: string;
  is_demo: boolean;
}

export interface AuditLogItem {
  id: number;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminOverviewData {
  total_users: number;
  student_count: number;
  restaurant_count: number;
  delivery_partner_count: number;
  admin_count: number;
  campus_count: number;
  collection_point_count: number;
  database_connected: boolean;
  backend_health: string;
  mcp_mode: string;
  mcp_status: string;
  demo_accounts_enabled: boolean;
  recent_audit_logs: AuditLogItem[];
}
