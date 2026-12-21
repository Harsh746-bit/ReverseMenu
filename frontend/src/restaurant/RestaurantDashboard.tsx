import {useRoom} from "@/services/market"
import { useState, type FormEvent } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import "@/restaurant/restaurant.css";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState, LoadingSkeleton, useToast } from "@/components";
import { extractApiErrorMessage } from "@/services/apiClient";
import { profileService } from "@/services/profileService";
import { DemandDetailDrawer } from "@/restaurant/components/DemandDetailDrawer";
import { RestaurantShell } from "@/restaurant/components/RestaurantShell";
import { useRestaurantNotifications } from "@/restaurant/hooks/useRestaurantNotifications";
import { useSavedDemands } from "@/restaurant/hooks/useSavedDemands";
import { AnalyticsPage } from "@/restaurant/pages/AnalyticsPage";
import { CreateOfferPage } from "@/restaurant/pages/CreateOfferPage";
import { ForecastingPage } from "@/restaurant/pages/ForecastingPage";
import { KitchenPage } from "@/restaurant/pages/KitchenPage";
import { MarketplacePage } from "@/restaurant/pages/MarketplacePage";
import { MyOffersPage } from "@/restaurant/pages/MyOffersPage";
import { NotificationsPage } from "@/restaurant/pages/NotificationsPage";
import { OverviewPage } from "@/restaurant/pages/OverviewPage";
import { ProfileSettingsPage } from "@/restaurant/pages/ProfileSettingsPage";
import { ProfitabilityPage } from "@/restaurant/pages/ProfitabilityPage";
import { SavedDemandsPage } from "@/restaurant/pages/SavedDemandsPage";
import { restaurantService } from "@/restaurant/restaurantService";
import type { AnonymizedDemandCluster } from "@/restaurant/types";

const PAGE_META: Record<string, { title: string; breadcrumb: string }> = {
  "/restaurant": { title: "Overview", breadcrumb: "Workspace / Overview" },
  "/restaurant/demands": { title: "Campus Demand Marketplace", breadcrumb: "Workspace / Campus Demands" },
  "/restaurant/saved": { title: "Saved Opportunities", breadcrumb: "Workspace / Saved Demands" },
  "/restaurant/offers": { title: "My Offers", breadcrumb: "Business / My Offers" },
  "/restaurant/offers/new": { title: "Create Bulk Offer", breadcrumb: "Business / Create Offer" },
  "/restaurant/kitchen": { title: "Kitchen Management", breadcrumb: "Business / Kitchen Management" },
  "/restaurant/profitability": { title: "Profitability Calculator", breadcrumb: "Intelligence / Profitability" },
  "/restaurant/forecasting": { title: "Demand Forecasting", breadcrumb: "Intelligence / Demand Forecasting" },
  "/restaurant/analytics": { title: "Analytics", breadcrumb: "Intelligence / Analytics" },
  "/restaurant/notifications": { title: "Notifications", breadcrumb: "Account / Notifications" },
  "/restaurant/profile": { title: "Restaurant Profile", breadcrumb: "Account / Restaurant Profile" },
  "/restaurant/settings": { title: "Settings", breadcrumb: "Account / Settings" },
};

export function RestaurantDashboard() {
  useRoom("restaurant")
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const [globalSearch, setGlobalSearch] = useState("");
  const [drawerDemand, setDrawerDemand] = useState<AnonymizedDemandCluster | null>(null);
  const [wizardDemand, setWizardDemand] = useState<AnonymizedDemandCluster | null>(null);

  const profileQuery = useQuery({
    queryKey: ["restaurant", "profile"],
    queryFn: () => profileService.getRestaurantProfile(),
  });

  const campusesQuery = useQuery({
    queryKey: ["campuses"],
    queryFn: () => profileService.getCampuses(),
  });

  const demandsQuery = useQuery({
    queryKey: ["restaurant", "demands"],refetchInterval:5000,
    queryFn: () => restaurantService.getDemandInbox(),
  });

  const offersQuery = useQuery({
    queryKey: ["restaurant", "offers"],
    queryFn: () => restaurantService.getMyOffers(),
  });

  const kitchenQuery = useQuery({
    queryKey: ["restaurant", "kitchen"],
    queryFn: () => restaurantService.getKitchenBatches(),
  });

  const forecastQuery = useQuery({
    queryKey: ["restaurant", "forecast"],
    queryFn: () => restaurantService.getForecast(),
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: (isAvailable: boolean) =>
      restaurantService.updateProfile({ is_available: isAvailable }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant", "profile"] });
      pushToast({ type: "success", title: "Kitchen availability updated" });
    },
    onError: (err) =>
      pushToast({
        type: "error",
        title: "Availability update failed",
        description: extractApiErrorMessage(err),
      }),
  });

  const profile = profileQuery.data;
  const demands = demandsQuery.data ?? [];
  const offers = offersQuery.data ?? [];
  const batches = kitchenQuery.data ?? [];

  const { savedIds, isSaved, toggleSave } = useSavedDemands(profile?.id, profile?.is_demo ?? true);
  const { notifications, unreadCount, markAsRead, markAllRead } = useRestaurantNotifications({
    demands,
    offers,
    batches,
    savedIds,
    maxCapacity: profile?.maximum_capacity ?? 60,
  });

  const meta = PAGE_META[location.pathname] ?? {
    title: "Restaurant Partner",
    breadcrumb: "Workspace",
  };

  const handleGlobalSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (location.pathname !== "/restaurant/demands") {
      navigate("/restaurant/demands");
    }
  };

  const handleCreateOfferFromDemand = (demand: AnonymizedDemandCluster) => {
    setDrawerDemand(null);
    setWizardDemand(demand);
    navigate("/restaurant/offers/new");
  };

  return (
    <RestaurantShell
      pageTitle={meta.title}
      breadcrumb={meta.breadcrumb}
      profile={profile}
      unreadNotifications={unreadCount}
      savedCount={savedIds.length}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onGlobalSearchSubmit={handleGlobalSearchSubmit}
      onToggleAvailability={() =>
        profile && toggleAvailabilityMutation.mutate(!profile.is_available)
      }
      isUpdatingAvailability={toggleAvailabilityMutation.isPending}
    >
      {profileQuery.isLoading && (
        <div className="space-y-4">
          <LoadingSkeleton className="h-24 w-full" />
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
        </div>
      )}

      {profileQuery.isError && (
        <ErrorState
          title="Could not load restaurant profile"
          message={extractApiErrorMessage(profileQuery.error)}
          onRetry={() => void profileQuery.refetch()}
        />
      )}

      {profile && (
        <Routes>
          <Route
            index
            element={
              <OverviewPage
                profile={profile}
                demands={demands}
                offers={offers}
                batches={batches}
                forecast={forecastQuery.data}
                onSelectDemand={setDrawerDemand}
              />
            }
          />
          <Route
            path="demands"
            element={
              <MarketplacePage
                demands={demands}
                maxCapacity={profile.maximum_capacity}
                isSaved={isSaved}
                onToggleSave={toggleSave}
                onViewDetails={setDrawerDemand}
                onCreateOffer={handleCreateOfferFromDemand}
                initialSearch={globalSearch}
              />
            }
          />
          <Route
            path="saved"
            element={
              <SavedDemandsPage
                demands={demands}
                maxCapacity={profile.maximum_capacity}
                isSaved={isSaved}
                onToggleSave={toggleSave}
                onViewDetails={setDrawerDemand}
                onCreateOffer={handleCreateOfferFromDemand}
              />
            }
          />
          <Route path="offers" element={<MyOffersPage offers={offers} />} />
          <Route
            path="offers/new"
            element={
              <CreateOfferPage
                profile={profile}
                campuses={campusesQuery.data ?? []}
                demands={demands}
                selectedDemand={wizardDemand}
                onSelectDemand={setWizardDemand}
              />
            }
          />
          <Route path="kitchen" element={<KitchenPage batches={batches} />} />
          <Route path="profitability" element={<ProfitabilityPage />} />
          <Route path="forecasting" element={<ForecastingPage forecast={forecastQuery.data} />} />
          <Route
            path="analytics"
            element={<AnalyticsPage demands={demands} offers={offers} batches={batches} />}
          />
          <Route
            path="notifications"
            element={
              <NotificationsPage
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkRead={markAsRead}
                onMarkAllRead={markAllRead}
              />
            }
          />
          <Route
            path="profile"
            element={<ProfileSettingsPage profile={profile} mode="profile" />}
          />
          <Route
            path="settings"
            element={<ProfileSettingsPage profile={profile} mode="settings" />}
          />
          <Route path="*" element={<Navigate to="/restaurant" replace />} />
        </Routes>
      )}

      <DemandDetailDrawer
        demand={drawerDemand}
        maxCapacity={profile?.maximum_capacity ?? 60}
        isSaved={drawerDemand ? isSaved(drawerDemand.demand_cluster_id) : false}
        onClose={() => setDrawerDemand(null)}
        onToggleSave={toggleSave}
        onCreateOffer={handleCreateOfferFromDemand}
      />
    </RestaurantShell>
  );
}
