import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/authentication/AuthContext";
import { ToastProvider } from "@/components";
import { AppRoutes } from "@/routes/AppRoutes";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";

vi.mock("@/services/market",()=>({useRoom:()=>{},money:(v:number)=>String(v),read:async (path:string)=>path==="/demands"?{rooms:[],offers:[],events:[],saved:[]}:[],useAction:()=>({})}))
vi.mock("@/services/authService", () => ({
  authService: {
    ensureCsrf: vi.fn().mockResolvedValue("mock-csrf"),
    login: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    getMe: vi.fn(),
  },
}));

vi.mock("@/services/profileService", () => ({
  profileService: {
    getStudentProfile: vi.fn(),
    getRestaurantProfile: vi.fn(),
    getDeliveryProfile: vi.fn(),
    getAdminOverview: vi.fn(),
  },
}));

function renderApp(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("ReverseMenu Frontend Foundation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders landing page with interactive simulator", () => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error("Unauthenticated"));
    renderApp("/");
    expect(
      screen.getByText(/What if your food got cheaper as more students joined\?/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Maharaja Veg Thali/i)).toBeInTheDocument();
  });

  it("validates login form inputs before submission", async () => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error("Unauthenticated"));
    const user = userEvent.setup();
    renderApp("/login");

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it("redirects unauthenticated users from protected route to login", async () => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error("Unauthenticated"));
    renderApp("/student");

    await waitFor(() => {
      expect(screen.getByText(/sign in to reversemenu/i)).toBeInTheDocument();
    });
  });

  it("redirects authenticated student away from admin route to unauthorized", async () => {
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 1,
      full_name: "Harsh",
      email: "student@example.test",
      phone_number: null,
      role: "STUDENT",
      is_active: true,
      is_verified: true,
      is_demo: true,
      last_login_at: null,
    });

    renderApp("/admin");
    await waitFor(() => {
      expect(screen.getByText(/access denied/i)).toBeInTheDocument();
    });
  });

  it("renders student dashboard with backend profile data", async () => {
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 1,
      full_name: "Harsh",
      email: "student@example.test",
      phone_number: null,
      role: "STUDENT",
      is_active: true,
      is_verified: true,
      is_demo: true,
      last_login_at: null,
    });
    vi.mocked(profileService.getStudentProfile).mockResolvedValue({
      id: 1,
      user_id: 1,
      full_name: "Harsh",
      email: "student@example.test",
      campus_id: 1,
      campus_name: "MIT Academy of Engineering",
      preferred_collection_point_id: 1,
      preferred_collection_point_name: "Hostel Gate",
      dietary_preference: "Vegetarian",
      monthly_budget_paise: 100000,
      preferred_meal_budget_paise: 8500,
      verification_status: "VERIFIED",
      is_demo: true,
    });

    renderApp("/student");
    await waitFor(() => {
      expect(screen.getByText(/welcome back, harsh/i)).toBeInTheDocument();
      expect(screen.getAllByText(/MIT Academy of Engineering/i).length).toBeGreaterThan(0);
    });
  });

  it("renders error state when admin overview fetch fails", async () => {
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 4,
      full_name: "ReverseMenu Admin",
      email: "admin@example.test",
      phone_number: null,
      role: "ADMIN",
      is_active: true,
      is_verified: true,
      is_demo: true,
      last_login_at: null,
    });
    vi.mocked(profileService.getAdminOverview).mockRejectedValue(new Error("Network error"));

    renderApp("/admin");
    await waitFor(() => {
      expect(screen.getByText(/could not load admin overview/i)).toBeInTheDocument();
    });
  });
});
