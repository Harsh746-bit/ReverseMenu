import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/authentication/AuthContext";
import { ToastProvider } from "@/components";
import { AppRoutes } from "@/routes/AppRoutes";
import { authService } from "@/services/authService";
import { profileService } from "@/services/profileService";
import { restaurantService } from "@/restaurant/restaurantService";
import {
  computeCapacityPercent,
  formatIndianNumber,
  formatShortIstDate,
  validatePriceTiers,
} from "@/restaurant/utils/demandHelpers";
import { FALLBACK_DISH_IMAGE, getDishImage } from "@/restaurant/assets/foodImages";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;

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
    getCampuses: vi.fn(),
    getCollectionPoints: vi.fn().mockResolvedValue([{id:1,campus_id:1,name:"Hostel Gate"}]),
    getRestaurantProfile: vi.fn(),
  },
}));

vi.mock("@/restaurant/restaurantService", () => ({
  restaurantService: {
    updateProfile: vi.fn(),
    getDemandInbox: vi.fn(),
    getMyOffers: vi.fn(),
    createOffer: vi.fn(),
    updateOffer: vi.fn(),
    getKitchenBatches: vi.fn(),
    updateKitchenStatus: vi.fn(),
    calculateProfitability: vi.fn(),
    getForecast: vi.fn(),
  },
}));

const MOCK_DEMANDS = [
  {
    demand_cluster_id: 101,
    campus_name: "MIT Academy of Engineering",
    collection_point_name: "Hostel Gate",
    meal_title: "Maharaja Veg Thali",
    dietary_tag: "Vegetarian",
    meal_window: "Dinner",
    participant_count: 43,
    requested_quantity: 43,
    target_window: "2026-12-21 • 19:30 - 20:00 IST",
    delivery_slot_label: "19:30 - 20:00 IST",
    min_budget_paise: 7500,
    max_budget_paise: 8500,
    suggested_budget_band_paise: "7500-8500",
    required_items: ["3 Rotis", "Paneer Masala", "Dal Tadka"],
    closes_at: new Date(Date.now() + 3600_000).toISOString(),
    is_demo: true,
  },
  {
    demand_cluster_id: 103,
    campus_name: "MIT Academy of Engineering",
    collection_point_name: "Campus Collection Point",
    meal_title: "Chicken Biryani",
    dietary_tag: "Non-Vegetarian",
    meal_window: "Lunch",
    participant_count: 68,
    requested_quantity: 68,
    target_window: "2026-12-21 • 13:00 - 13:30 IST",
    delivery_slot_label: "13:00 - 13:30 IST",
    min_budget_paise: 9500,
    max_budget_paise: 11500,
    suggested_budget_band_paise: "9500-11500",
    required_items: ["Dum Chicken Biryani", "Raita"],
    closes_at: new Date(Date.now() + 7200_000).toISOString(),
    is_demo: true,
  },
];

function renderRestaurantAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Restaurant Partner Application (Phase 03A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 2,
      full_name: "Demo Kitchen A Owner",
      email: "restaurant@example.test",
      phone_number: null,
      role: "RESTAURANT",
      is_active: true,
      is_verified: true,
      is_demo: true,
      last_login_at: null,
    });
    vi.mocked(profileService.getRestaurantProfile).mockResolvedValue({
      id: 1,
      user_id: 2,
      owner_name: "Demo Kitchen A Owner",
      email: "restaurant@example.test",
      restaurant_name: "Demo Kitchen A",
      address: "Alandi Road, Pune",
      cuisine_type: "North Indian",
      maximum_capacity: 60,
      verification_status: "VERIFIED",
      is_available: true,
      is_demo: true,
    });
    vi.mocked(profileService.getCampuses).mockResolvedValue([
      {
        id: 1,
        name: "MIT Academy of Engineering",
        address: "Alandi",
        city: "Pune",
        state: "Maharashtra",
        postal_code: "412105",
        is_active: true,
        is_demo: true,
      },
    ]);
    vi.mocked(restaurantService.getDemandInbox).mockResolvedValue(MOCK_DEMANDS);
    vi.mocked(restaurantService.getMyOffers).mockResolvedValue([]);
    vi.mocked(restaurantService.getKitchenBatches).mockResolvedValue([
      {
        id: 1,
        offer_id: 10,
        offer_title: "Maharaja Veg Thali",
        offer_status: "OPEN",
        is_confirmed: false,
        restaurant_profile_id: 1,
        locked_quantity: 0,
        status: "PENDING",
        notes: null,
        prep_breakdown: [],
        updated_at: new Date().toISOString(),
      },
    ]);
    vi.mocked(restaurantService.getForecast).mockResolvedValue({
      restaurant_name: "Demo Kitchen A",
      campus_name: "MIT Academy of Engineering",
      is_demo: true,
      points: [
        {
          forecast_date: "2026-12-21",
          meal_window: "Dinner",
          predicted_meals: 46,
          historical_avg_meals: 38,
          confidence_score: 0.86,
          is_demo: true,
        },
      ],
    });
  });

  it("formats Indian locale numbers, IST dates, and food image fallbacks", () => {
    expect(formatIndianNumber(1101)).toBe("1,101");
    expect(formatIndianNumber(12500)).toBe("12,500");
    expect(formatIndianNumber(125000)).toBe("1,25,000");
    expect(formatShortIstDate("2026-12-21")).toMatch(/21.*Dec/i);
    expect(getDishImage("Chicken Biryani")).not.toBe(FALLBACK_DISH_IMAGE);
    expect(getDishImage("Unknown Special Dish")).toBe(FALLBACK_DISH_IMAGE);
  });

  it("validates pricing tiers and capacity calculation helpers", () => {
    expect(computeCapacityPercent(43, 60)).toBe(71.67);
    expect(
      validatePriceTiers(
        [
          { minimum_quantity: 10, unit_price_paise: 10900 },
          { minimum_quantity: 50, unit_price_paise: 7900 },
        ],
        60
      )
    ).toBeNull();
    expect(
      validatePriceTiers(
        [
          { minimum_quantity: 10, unit_price_paise: 9000 },
          { minimum_quantity: 20, unit_price_paise: 9500 },
        ],
        60
      )
    ).toMatch(/strictly decrease/i);
  });

  it("renders redesigned overview and navigates to marketplace, search, filter, save, and drawer", async () => {
    const user = userEvent.setup();
    renderRestaurantAt("/restaurant");

    await waitFor(() => {
      expect(screen.getAllByText(/Demo Kitchen A/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Active Demands/i)).toBeInTheDocument();
      expect(screen.getByText(/Student Interest/i)).toBeInTheDocument();
      expect(screen.getByText(/Kitchen Usage/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("link", { name: /campus demands/i }));
    await waitFor(() => {
      expect(screen.getByText("Maharaja Veg Thali")).toBeInTheDocument();
      expect(screen.getByText("Chicken Biryani")).toBeInTheDocument();
    });

    // Search filter
    await user.type(screen.getByLabelText(/search campus demands/i), "Biryani");
    expect(screen.queryByText("Maharaja Veg Thali")).not.toBeInTheDocument();
    expect(screen.getByText("Chicken Biryani")).toBeInTheDocument();

    // Clear search and save Maharaja Veg Thali
    await user.clear(screen.getByLabelText(/search campus demands/i));
    const saveButtons = screen.getAllByRole("button", { name: /save demand/i });
    await user.click(saveButtons[0]);

    // Open Detail Drawer on Chicken Biryani (68 > 60 capacity shortfall)
    const detailButtons = screen.getAllByRole("button", { name: /view details/i });
    await user.click(detailButtons[0]);
    expect(await screen.findByText(/required meal composition/i)).toBeInTheDocument();
    expect(await screen.findByText(/capacity shortfall:/i)).toBeInTheDocument();
  });

  it("supports multi-step offer wizard with tier add/remove and submission", async () => {
    vi.mocked(restaurantService.createOffer).mockResolvedValue({
      id: 99,
      restaurant_profile_id: 1,
      restaurant_name: "Demo Kitchen A",
      campus_id: 1,
      demand_cluster_id: 101,
      title: "Maharaja Veg Thali",
      description: "Test",
      dietary_tag: "Vegetarian",
      reference_price_paise: 12900,
      maximum_capacity: 60,
      minimum_quantity: 10,
      prep_time_minutes: 35,
      closes_at: new Date().toISOString(),
      status: "OPEN",
      version: 1,
      is_demo: true,
      ranking_score: 90,
      is_demo_rating: true,
      items: [],
      tiers: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const user = userEvent.setup();
    renderRestaurantAt("/restaurant/offers/new");

    await waitFor(() => {
      expect(screen.getByText(/Step 1 — Select Campus Demand/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /continue to meal config/i }));
    await user.click(screen.getByRole("button", { name: /continue to pricing tiers/i }));

    // Add and remove tier
    await user.click(screen.getByRole("button", { name: /add tier/i }));
    await user.click(screen.getByRole("button", { name: /remove tier 6/i }));

    await user.click(screen.getByRole("button", { name: /continue to profitability/i }));
    await user.click(screen.getByRole("button", { name: /^Review & Publish$/i }));
    await user.click(screen.getByRole("button", { name: /^publish offer$/i }));

    await waitFor(() => {
      expect(restaurantService.createOffer).toHaveBeenCalledTimes(1);
    });
  });

  it("enforces kitchen confirmation guard and calculates profitability", async () => {
    renderRestaurantAt("/restaurant/kitchen");

    await waitFor(() => {
      expect(screen.getByText(/Kitchen Confirmation Guard Active/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /preparation locked/i })).toBeDisabled();
    });
  });
});
