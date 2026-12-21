import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components";
import { AdminDashboard } from "./AdminDashboard";
import { DeliveryDashboard } from "@/delivery/DeliveryDashboard";
import { apiClient } from "@/services/apiClient";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: 1 } }) }));
vi.mock("@/services/profileService", () => ({
  profileService: {
    getAdminOverview: async () => ({}),
    getDeliveryProfile: async () => ({
      full_name: "Demo Rider",
      maximum_meal_capacity: 15,
    }),
  },
}));
vi.mock("@/services/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
  extractApiErrorMessage: () => "Connection failed",
}));
function mount(delivery = false) {
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        {delivery ? <DeliveryDashboard /> : <AdminDashboard />}
      </ToastProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
const operations = {
  metrics: { "Confirmed meals": 0 },
  tables: {
    "Order batches": [],
    "Live marketplace": [],
    "Pricing monitor": [{ id: 7, current_unit_price_paise: 8400 }],
  },
  demo: true,
};
describe("Partner operations", () => {
  it("loads the dashboard and searches pricing snapshots", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: operations } });
    const user = mount();
    expect(document.querySelector(".animate-pulse")).toBeTruthy();
    await screen.findByText("Confirmed meals");
    await user.click(screen.getByRole("button", { name: "Pricing monitor" }));
    expect(await screen.findByText("₹84")).toBeVisible();
    await user.type(screen.getByRole("searchbox"), "missing");
    expect(screen.getByText("No matching records.")).toBeVisible();
  });
  it("uses the server threshold and sends custom budgets in paise", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: operations } });
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        data: {
          quote: {
            status: "OPEN",
            current_unit_price_paise: 8400,
            next_threshold: 50,
            additional_eligible_meals_needed: 1,
            eligible_meals: 43,
          },
          title: "Synthetic lunch",
          tiers: [[50, 7900]],
          participants: [],
          history: [],
          reference: 12900,
        },
      },
    });
    const user = mount();
    await user.click(
      (await screen.findAllByRole("button", { name: "Pricing demo" }))[0],
    );
    expect(
      await screen.findByText("1 more eligible meal for 50"),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add participant" }));
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith("/admin/demo", {
        scenario: "stage",
        action: "add",
        quantity: 1,
        cap: 8400,
      }),
    );
  });
  it("requires the rider to verify package quantity", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        data: [{ id: 5, status: "ARRIVED_AT_RESTAURANT", quantity: 15 }],
      },
    });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = mount(true);
    await user.type(await screen.findByRole("spinbutton"), "15");
    await user.click(screen.getByText("Confirm pickup"));
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith("/deliveries/trips/5", {
        status: "PICKED_UP",
        quantity: 15,
        code: "",
      }),
    );
    vi.restoreAllMocks();
  });
});
