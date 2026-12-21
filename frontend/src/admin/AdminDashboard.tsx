import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Bike,
  Building2,
  ChefHat,
  Cpu,
  Database,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Badge,
  Card,
  DashboardLayout,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatCard,
  type DataTableColumn,
  type NavItem,
} from "@/components";
import { profileService } from "@/services/profileService";
import { extractApiErrorMessage } from "@/services/apiClient";
import type { AuditLogItem } from "@/types/api";
import { formatDateTimeIst } from "@/utils/format";

const ADMIN_NAV: NavItem[] = [
  { label: "System Overview", to: "/admin", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Analytics", to: "/admin#analytics", icon: <Activity className="h-4 w-4" />, badge: "Phase 2" },
];

const AUDIT_COLUMNS: DataTableColumn<AuditLogItem>[] = [
  {
    key: "action",
    header: "Action",
    render: (row) => <Badge variant="orange">{row.action}</Badge>,
  },
  {
    key: "actor",
    header: "Actor",
    render: (row) => row.actor_email || "System",
  },
  {
    key: "entity",
    header: "Entity",
    render: (row) => `${row.entity_type}${row.entity_id ? ` #${row.entity_id}` : ""}`,
  },
  {
    key: "created_at",
    header: "Timestamp (IST)",
    render: (row) => formatDateTimeIst(row.created_at),
  },
];

export function AdminDashboard() {
  const { data: overview, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => profileService.getAdminOverview(),
  });

  return (
    <DashboardLayout
      title="Swiggy Admin Overview"
      roleLabel="Member 3 • Admin & Integration"
      navItems={ADMIN_NAV}
    >
      {isLoading && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
            <LoadingSkeleton className="h-28" />
          </div>
          <LoadingSkeleton className="h-64 w-full" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load admin overview"
          message={extractApiErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      )}

      {overview && (
        <div className="space-y-6">
          {/* Real Database Counts */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Registered Users"
              value={overview.total_users}
              hint="Live PostgreSQL count"
              icon={<Users className="h-4 w-4" />}
            />
            <StatCard
              label="Students"
              value={overview.student_count}
              hint="Verified campus accounts"
              icon={<GraduationCap className="h-4 w-4" />}
            />
            <StatCard
              label="Restaurants"
              value={overview.restaurant_count}
              hint="Kitchen partners"
              icon={<ChefHat className="h-4 w-4" />}
            />
            <StatCard
              label="Delivery Partners"
              value={overview.delivery_partner_count}
              hint="Campus riders"
              icon={<Bike className="h-4 w-4" />}
            />
            <StatCard
              label="Campuses"
              value={overview.campus_count}
              hint={`${overview.collection_point_count} collection points`}
              icon={<Building2 className="h-4 w-4" />}
            />
          </div>

          {/* System Health & MCP Diagnostics */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#16A34A]">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">PostgreSQL</p>
                  <p className="text-sm font-bold text-[#18181B]">
                    {overview.database_connected ? "Connected" : "Disconnected"}
                  </p>
                </div>
              </div>
              <Badge variant={overview.database_connected ? "success" : "error"}>
                {overview.database_connected ? "OK" : "DOWN"}
              </Badge>
            </Card>

            <Card className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#16A34A]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Backend Health</p>
                  <p className="text-sm font-bold capitalize text-[#18181B]">
                    {overview.backend_health}
                  </p>
                </div>
              </div>
              <Badge variant="success">API v1</Badge>
            </Card>

            <Card className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#FC8019]">
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Swiggy MCP Mode</p>
                  <p className="text-sm font-bold text-[#18181B]">
                    {overview.mcp_status} ({overview.mcp_mode})
                  </p>
                </div>
              </div>
              <Badge variant={overview.mcp_status === "Connected" ? "success" : "orange"}>
                {overview.mcp_status}
              </Badge>
            </Card>
          </div>

          {/* Audit Activity */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#18181B]">Recent Audit Activity</h2>
              <Badge variant="neutral">{overview.recent_audit_logs.length} events</Badge>
            </div>
            <DataTable
              columns={AUDIT_COLUMNS}
              data={overview.recent_audit_logs}
              keyExtractor={(row) => row.id}
              emptyMessage="No audit log entries recorded yet."
            />
          </div>

          {/* Future Analytics Placeholders */}
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="Marketplace Analytics, Batch Locking & Settlements (Planned — Member 3)"
            description="Dynamic pricing batch monitoring, simulated payment/refund resolution, and consolidated delivery analytics will be added in Phase 02."
          />
        </div>
      )}
    </DashboardLayout>
  );
}
