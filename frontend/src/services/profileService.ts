import { apiClient } from "@/services/apiClient";
import type {
  AdminOverviewData,
  ApiSuccessResponse,
  CampusItem,
  CollectionPointItem,
  DeliveryProfileData,
  RestaurantProfileData,
  StudentProfileData,
} from "@/types/api";

export const profileService = {
  async getCampuses(): Promise<CampusItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CampusItem[]>>("/campuses");
    return res.data.data;
  },

  async getCollectionPoints(campusId?: number): Promise<CollectionPointItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CollectionPointItem[]>>("/collection-points", {
      params: campusId ? { campus_id: campusId } : undefined,
    });
    return res.data.data;
  },

  async getStudentProfile(): Promise<StudentProfileData> {
    const res = await apiClient.get<ApiSuccessResponse<StudentProfileData>>("/students/me");
    return res.data.data;
  },

  async getRestaurantProfile(): Promise<RestaurantProfileData> {
    const res = await apiClient.get<ApiSuccessResponse<RestaurantProfileData>>("/restaurants/me");
    return res.data.data;
  },

  async getDeliveryProfile(): Promise<DeliveryProfileData> {
    const res = await apiClient.get<ApiSuccessResponse<DeliveryProfileData>>("/deliveries/me");
    return res.data.data;
  },

  async getAdminOverview(): Promise<AdminOverviewData> {
    const res = await apiClient.get<ApiSuccessResponse<AdminOverviewData>>("/admin/overview");
    return res.data.data;
  },
};
