import { it, vi, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { StudentDashboard } from "./StudentDashboard";
import { apiClient } from "@/services/apiClient";
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: 1 } }) }));
vi.mock("@/services/profileService", () => ({
  profileService: {
    getStudentProfile: async () => ({
      full_name: "Asha",
      preferred_meal_budget_paise: 9500,
      monthly_budget_paise: 200000,
    }),
  },
}));
vi.mock("@/services/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
  extractApiErrorMessage: () => "Retry",
}));
function mount(view: string) {
  const late = new Date(Date.now() + 3600000).toISOString();
  const market = {
    rooms: [],
    saved: [],
    events: [],
    offers: [
      {
        id: 8,
        version: 2,
        restaurant_name: "Kitchen",
        title: "Poha",
        items: [],
        delivery_start: late,
        closes_at: late,
        pricing: {
          eligible_meals: 4,
          waiting_meals: 1,
          current_unit_price_paise: 9900,
          next_threshold: 6,
          next_unit_price_paise: 8900,
          additional_eligible_meals_needed: 1,
        },
        tiers: [
          { minimum_quantity: 4, unit_price_paise: 9900 },
          { minimum_quantity: 6, unit_price_paise: 8900 },
        ],
      },
    ],
  };
  vi.mocked(apiClient.get).mockImplementation(async (url) => ({
    data: { data: url === "/demands" ? market : [] },
  }));
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/student?view=" + view]}>
        <StudentDashboard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it("shows the server threshold and submits conditional authorization in paise", async () => {
  const user = userEvent.setup();
  mount("Deals");
  expect(await screen.findByText("1 more for ₹89")).toBeVisible();
  await user.click(screen.getByText("Join offer"));
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByText("Confirm participation"));
  await waitFor(() =>
    expect(apiClient.post).toHaveBeenCalledWith(
      "/commitments",
      expect.objectContaining({
        offer_id: 8,
        offer_version: 2,
        max_unit_price_paise: 9500,
        allow_conditional: true,
      }),
      expect.objectContaining({
        headers: { "Idempotency-Key": expect.any(String) },
      }),
    ),
  );
});
it("reviews matched demands before submitting a separate request", async () => {
  const user = userEvent.setup();
  vi.mocked(apiClient.post).mockResolvedValue({
    data: { data: { matches: [1] } },
  });
  mount("Create");
  await user.type(await screen.findByLabelText("Meal name"), "Dal rice");
  await user.type(screen.getByLabelText("Food item"), "Dal");
  await user.click(screen.getByText("Find matches & post"));
  await user.click(await screen.findByText("Create separate demand"));
  expect(apiClient.post).toHaveBeenLastCalledWith(
    "/demands",
    expect.objectContaining({ separate: true, cap: 9500 }),
  );
});
