import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Clock,
  Flame,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Sparkles,
  Utensils,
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
import { formatInrFromPaise } from "@/utils/format";

const STUDENT_NAV: NavItem[] = [
  { label: "Overview", to: "/student", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Create Demand", to: "/student#create-demand", icon: <PlusCircle className="h-4 w-4" />, badge: "Phase 2" },
  { label: "Live Deals", to: "/student#live-deals", icon: <Flame className="h-4 w-4" />, badge: "Phase 2" },
  { label: "Order History", to: "/student#orders", icon: <Clock className="h-4 w-4" />, badge: "Phase 2" },
];

export function StudentDashboard() {
  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["student", "profile"],
    queryFn: () => profileService.getStudentProfile(),
  });

  return (
    <DashboardLayout
      title="Student Dashboard"
      roleLabel="Member 1 • Student Portal"
      navItems={STUDENT_NAV}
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
          title="Could not load student profile"
          message={extractApiErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      )}

      {profile && (
        <div className="space-y-6">
          {/* Greeting & Campus Banner */}
          <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#18181B]">
                  Welcome back, {profile.full_name}
                </h2>
                {profile.is_demo && <Badge variant="orange">Demo Account</Badge>}
                <Badge variant="success">{profile.verification_status}</Badge>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[#71717A]">
                <MapPin className="h-4 w-4 text-[#FC8019]" />
                <span>
                  {profile.campus_name} •{" "}
                  {profile.preferred_collection_point_name || "No collection point selected"}
                </span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[#71717A]">Dietary Preference</p>
              <p className="text-sm font-bold text-[#18181B]">{profile.dietary_preference}</p>
            </div>
          </Card>

          {/* Budget & Profile Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Preferred Meal Budget"
              value={formatInrFromPaise(profile.preferred_meal_budget_paise)}
              hint="Max per-meal ceiling"
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatCard
              label="Monthly Food Budget"
              value={formatInrFromPaise(profile.monthly_budget_paise)}
              hint="Configured monthly cap"
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatCard
              label="Collection Point"
              value={profile.preferred_collection_point_name || "Unset"}
              hint={profile.campus_name}
              icon={<MapPin className="h-4 w-4" />}
            />
            <StatCard
              label="Diet Profile"
              value={profile.dietary_preference}
              hint={profile.email}
              icon={<Utensils className="h-4 w-4" />}
            />
          </div>

          {/* Member 1 Phase 02+ Placeholders */}
          <div className="grid gap-4 lg:grid-cols-2">
            <EmptyState
              icon={<PlusCircle className="h-5 w-5" />}
              title="Create Meal Demand (Planned — Member 1)"
              description="Manual and natural-language food demand creation will be implemented in frontend/src/student/ during Phase 02."
            />
            <EmptyState
              icon={<Flame className="h-5 w-5" />}
              title="Live Campus Deals & Rooms (Planned — Member 1)"
              description="Real-time group demand rooms, restaurant offer comparison, and voting will appear here."
            />
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="AI Recommendations (Planned — Member 1)"
              description="Personalized demand matching and similar meal suggestions powered by backend/recommendations/."
            />
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="Order History & Notifications (Planned — Member 1)"
              description="Past batch orders, collective savings tracker, and real-time status notifications."
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
