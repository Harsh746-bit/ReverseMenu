import { apiClient } from "@/services/apiClient";
import type { ApiSuccessResponse, RestaurantProfileData } from "@/types/api";
import type {
  AnonymizedDemandCluster,
  ForecastSummaryData,
  KitchenBatchOut,
  KitchenStatusValue,
  OfferCreatePayload,
  OfferOut,
  OfferUpdatePayload,
  ProfitabilityRequest,
  ProfitabilityResult,
  RestaurantProfileUpdatePayload,
} from "@/restaurant/types";

export const restaurantService = {
  async updateProfile(payload: RestaurantProfileUpdatePayload): Promise<RestaurantProfileData> {
    const res = await apiClient.patch<ApiSuccessResponse<RestaurantProfileData>>(
      "/restaurants/me",
      payload
    );
    return res.data.data;
  },

  async getDemandInbox(dietaryTag?: string): Promise<AnonymizedDemandCluster[]> {
    const res = await apiClient.get<ApiSuccessResponse<AnonymizedDemandCluster[]>>(
      "/restaurants/demands",
      { params: dietaryTag ? { dietary_tag: dietaryTag } : undefined }
    );
    return res.data.data;
  },

  async getMyOffers(): Promise<OfferOut[]> {
    const res = await apiClient.get<ApiSuccessResponse<OfferOut[]>>("/offers", {
      params: { mine_only: true },
    });
    return res.data.data;
  },

  async createOffer(payload: OfferCreatePayload): Promise<OfferOut> {
    const res = await apiClient.post<ApiSuccessResponse<OfferOut>>("/offers", payload);
    return res.data.data;
  },

  async updateOffer(offerId: number, payload: OfferUpdatePayload): Promise<OfferOut> {
    const res = await apiClient.patch<ApiSuccessResponse<OfferOut>>(`/offers/${offerId}`, payload);
    return res.data.data;
  },

  async getKitchenBatches(): Promise<KitchenBatchOut[]> {
    const res = await apiClient.get<ApiSuccessResponse<KitchenBatchOut[]>>("/kitchen/batches");
    return res.data.data;
  },

  async updateKitchenStatus(batchId: number, status: KitchenStatusValue): Promise<KitchenBatchOut> {
    const res = await apiClient.patch<ApiSuccessResponse<KitchenBatchOut>>(
      `/kitchen/${batchId}/status`,
      { status }
    );
    return res.data.data;
  },

  async calculateProfitability(payload: ProfitabilityRequest): Promise<ProfitabilityResult> {
    const res = await apiClient.post<ApiSuccessResponse<ProfitabilityResult>>(
      "/restaurants/profitability/calculate",
      payload
    );
    return res.data.data;
  },

  async getForecast(): Promise<ForecastSummaryData> {
    const res = await apiClient.get<ApiSuccessResponse<ForecastSummaryData>>("/forecast");
    return res.data.data;
  },
};
