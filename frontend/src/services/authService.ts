import { apiClient, setCsrfToken } from "@/services/apiClient";
import type {
  ApiSuccessResponse,
  LoginPayload,
  LoginResponseData,
  UserSummary,
} from "@/types/api";

export const authService = {
  async ensureCsrf(): Promise<string> {
    const res = await apiClient.get<ApiSuccessResponse<{ csrf_token: string }>>("/auth/csrf");
    const token = res.data.data.csrf_token;
    setCsrfToken(token);
    return token;
  },

  async login(payload: LoginPayload): Promise<LoginResponseData> {
    await this.ensureCsrf();
    const res = await apiClient.post<ApiSuccessResponse<LoginResponseData>>("/auth/login", payload);
    setCsrfToken(res.data.data.csrf_token);
    return res.data.data;
  },

  async logout(): Promise<void> {
    await this.ensureCsrf();
    await apiClient.post<ApiSuccessResponse<{ logged_out: boolean }>>("/auth/logout");
    setCsrfToken(null);
  },

  async getMe(): Promise<UserSummary> {
    const res = await apiClient.get<ApiSuccessResponse<UserSummary>>("/auth/me");
    await this.ensureCsrf();
    return res.data.data;
  },
};
