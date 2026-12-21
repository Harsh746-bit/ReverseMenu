import { useQuery } from "@tanstack/react-query";
import { Bike, CheckCircle2, Clock, LayoutDashboard, PackageCheck, Wallet } from "lucide-react";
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

const DELIVERY_NAV: NavItem[] = [
  { label: "Rider Home", to: "/delivery", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Assignments", to: "/delivery#assignments", icon: <PackageCheck className="h-4 w-4" />, badge: "Phase 2" },
  { label: "History", to: "/delivery#history", icon: <Clock className="h-4 w-4" />, badge: "Phase 2" },
];

export function DeliveryDashboard() {
  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["delivery", "profile"],
    queryFn: () => profileService.getDeliveryProfile(),
  });

  return (
    <DashboardLayout
      title="Delivery Partner"
      roleLabel="Member 3 • Rider Portal"
      navItems={DELIVERY_NAV}
    >
      {isLoading && (
        <div className="space-y-4">
          <LoadingSkeleton className="h-28 w-full" />
          <LoadingSkeleton className="h-28 w-full" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load delivery profile"
          message={extractApiErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      )}

      {profile && (
        <div className="mx-auto max-w-2xl space-y-5 lg:max-w-none">
          <Card className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#18181B]">{profile.full_name}</h2>
                {profile.is_demo && <Badge variant="orange">Demo Rider</Badge>}
                <Badge variant="success">{profile.availability_status}</Badge>
              </div>
              <p className="mt-1 text-sm text-[#71717A]">{profile.email}</p>
            </div>
            <Badge variant="neutral">{profile.verification_status}</Badge>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Vehicle Type"
              value={profile.vehicle_type}
              hint="Registered transport"
              icon={<Bike className="h-4 w-4" />}
            />
            <StatCard
              label="Carrying Capacity"
              value={`${profile.maximum_meal_capacity} meals`}
              hint="Max consolidated batch size"
              icon={<PackageCheck className="h-4 w-4" />}
            />
            <StatCard
              label="Availability"
              value={profile.availability_status}
              hint="Current shift status"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <EmptyState
              icon={<PackageCheck className="h-5 w-5" />}
              title="Active Batch Assignments (Planned — Member 3)"
              description="Consolidated campus delivery assignments and pickup verification codes will appear here."
            />
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Delivery History & Earnings (Planned — Member 3)"
              description="Completed campus drop-offs and per-batch rider payouts."
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
