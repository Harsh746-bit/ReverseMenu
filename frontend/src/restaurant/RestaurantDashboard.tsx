import { useQuery } from "@tanstack/react-query";
import {
  ChefHat,
  Flame,
  LayoutDashboard,
  LineChart,
  MapPin,
  PlusSquare,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Card,
  DashboardLayout,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatCard,
  type NavItem,
} from "@/components";
import { profileService } from "@/services/profileService";
import { extractApiErrorMessage } from "@/services/apiClient";

const RESTAURANT_NAV: NavItem[] = [
  { label: "Overview", to: "/restaurant", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Demand Inbox", to: "/restaurant#demands", icon: <Flame className="h-4 w-4" />, badge: "Phase 2" },
  { label: "Create Offer", to: "/restaurant#offers", icon: <PlusSquare className="h-4 w-4" />, badge: "Phase 2" },
  { label: "Forecasting", to: "/restaurant#forecast", icon: <LineChart className="h-4 w-4" />, badge: "Phase 2" },
];

export function RestaurantDashboard() {
  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["restaurant", "profile"],
    queryFn: () => profileService.getRestaurantProfile(),
  });

  return (
    <DashboardLayout
      title="Restaurant Partner Dashboard"
      roleLabel="Member 2 • Restaurant Portal"
      navItems={RESTAURANT_NAV}
    >
      {isLoading && (
        <div className="space-y-4">
          <LoadingSkeleton className="h-28 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load restaurant profile"
          message={extractApiErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      )}

      {profile && (
        <div className="space-y-6">
          <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#18181B]">{profile.restaurant_name}</h2>
                {profile.is_demo && <Badge variant="orange">Demo Partner</Badge>}
                <Badge variant={profile.is_available ? "success" : "error"}>
                  {profile.is_available ? "Accepting Batches" : "Unavailable"}
                </Badge>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[#71717A]">
                <MapPin className="h-4 w-4 text-[#FC8019]" />
                <span>{profile.address}</span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[#71717A]">Primary Cuisine</p>
              <p className="text-sm font-bold text-[#18181B]">{profile.cuisine_type}</p>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Kitchen Capacity"
              value={`${profile.maximum_capacity} meals`}
              hint="Max per batch window"
              icon={<ChefHat className="h-4 w-4" />}
            />
            <StatCard
              label="Availability Status"
              value={profile.is_available ? "Available" : "Paused"}
              hint="Partner readiness"
              icon={<Flame className="h-4 w-4" />}
            />
            <StatCard
              label="Verification"
              value={profile.verification_status}
              hint={`Owner: ${profile.owner_name}`}
              icon={<ChefHat className="h-4 w-4" />}
            />
            <StatCard
              label="Cuisine Specialty"
              value={profile.cuisine_type}
              hint={profile.email}
              icon={<TrendingUp className="h-4 w-4" />}
            />
          </div>

          {/* Member 2 Phase 02+ Placeholders */}
          <div className="grid gap-4 lg:grid-cols-2">
            <EmptyState
              icon={<Flame className="h-5 w-5" />}
              title="Campus Demand Marketplace (Planned — Member 2)"
              description="Anonymized student meal demand clusters near MITAOE will appear here for bidding."
            />
            <EmptyState
              icon={<PlusSquare className="h-5 w-5" />}
              title="Bulk Offer & Tier Editor (Planned — Member 2)"
              description="Configure meal items, preparation time, and descending quantity-based pricing tiers."
            />
            <EmptyState
              icon={<ChefHat className="h-5 w-5" />}
              title="Kitchen Preparation Management (Planned — Member 2)"
              description="View locked batch quantities (e.g., 50 thalis = 150 rotis) and publish kitchen status."
            />
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Earnings & Demand Forecasting (Planned — Member 2)"
              description="Contribution margin calculator, historical demand forecasts, and batch settlements."
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
