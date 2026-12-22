import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChefHat,
  Flame,
  PlusSquare,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Button, Card, EmptyState, StatCard } from "@/components";
import { getDishImage } from "@/restaurant/assets/foodImages";
import type {
  AnonymizedDemandCluster,
  ForecastSummaryData,
  KitchenBatchOut,
  OfferOut,
} from "@/restaurant/types";
import {
  computeCapacityPercent,
  formatCountdown,
  formatIndianNumber,
  formatShortIstDate,
} from "@/restaurant/utils/demandHelpers";
import type { RestaurantProfileData } from "@/types/api";
import { formatInrFromPaise } from "@/utils/format";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function OverviewPage({
  profile,
  demands,
  offers,
  batches,
  forecast,
  onSelectDemand,
}: {
  profile: RestaurantProfileData;
  demands: AnonymizedDemandCluster[];
  offers: OfferOut[];
  batches: KitchenBatchOut[];
  forecast: ForecastSummaryData | undefined;
  onSelectDemand: (demand: AnonymizedDemandCluster) => void;
}) {
  const [trendRange, setTrendRange] = useState<"7d" | "3d">("7d");

  const totalInterested = useMemo(
    () => demands.reduce((acc, d) => acc + d.participant_count, 0),
    [demands]
  );
  const activeOffers = useMemo(
    () => offers.filter((o) => o.status === "OPEN").length,
    [offers]
  );
  const confirmedMeals = useMemo(
    () => batches.filter((b) => b.is_confirmed).reduce((acc, b) => acc + b.locked_quantity, 0),
    [batches]
  );
  const kitchenUtilizationPct =
    profile.maximum_capacity > 0
      ? Math.round((confirmedMeals / profile.maximum_capacity) * 100)
      : 0;

  const categoryDist = useMemo(() => {
    const counts: Record<string, number> = {
      Vegetarian: 0,
      "Non-Vegetarian": 0,
      Jain: 0,
      Vegan: 0,
    };
    for (const d of demands) {
      counts[d.dietary_tag] = (counts[d.dietary_tag] ?? 0) + 1;
    }
    return Object.entries(counts).map(([category, count]) => ({ category, count }));
  }, [demands]);

  const trendData = useMemo(() => {
    const pts = forecast?.points ?? [];
    const sliced = trendRange === "3d" ? pts.slice(0, 3) : pts;
    return sliced.map((p) => ({
      ...p,
      dateLabel: formatShortIstDate(p.forecast_date),
    }));
  }, [forecast, trendRange]);

  const priorityOpportunities = useMemo(
    () =>
      [...demands]
        .sort((a, b) => b.participant_count - a.participant_count)
        .slice(0, 5),
    [demands]
  );

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <Card className="flex flex-col justify-between gap-4 border-[#E4E7EC] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-[#101828]">
              {getGreeting()}, {profile.restaurant_name}
            </h2>
            {profile.is_demo && <Badge variant="orange">Demo Partner</Badge>}
          </div>
          <p className="mt-1 text-sm text-[#667085]">
            Discover campus meal opportunities near MITAOE and manage your upcoming kitchen batches.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/restaurant/demands">
            <Button variant="outline" size="sm" leftIcon={<Flame className="h-4 w-4" />}>
              Explore Demands
            </Button>
          </Link>
          <Link to="/restaurant/offers/new">
            <Button variant="primary" size="sm" leftIcon={<PlusSquare className="h-4 w-4" />}>
              Create Bulk Offer
            </Button>
          </Link>
        </div>
      </Card>

      {/* 6 Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          label="Active Demands"
          value={formatIndianNumber(demands.length)}
          hint="Student and demo requests"
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="Student Interest"
          value={formatIndianNumber(totalInterested)}
          hint="Expressions of interest"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Active Offers"
          value={formatIndianNumber(activeOffers)}
          hint="Live campus offers"
          icon={<PlusSquare className="h-4 w-4" />}
        />
        <StatCard
          label="Confirmed Meals"
          value={formatIndianNumber(confirmedMeals)}
          hint={confirmedMeals === 0 ? "Awaiting batch lock" : "Locked & confirmed"}
          icon={<ChefHat className="h-4 w-4" />}
        />
        <StatCard
          label="Kitchen Usage"
          value={`${kitchenUtilizationPct}%`}
          hint={`${formatIndianNumber(confirmedMeals)} / ${formatIndianNumber(profile.maximum_capacity)} meals`}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Contribution"
          value={batches.some(b=>b.contribution_paise!=null)?formatInrFromPaise(batches.reduce((sum,b)=>sum+(b.contribution_paise??0),0)):"—"}
          hint="Settled batches before overheads"
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#101828]">Campus Demand Trend</h3>
                <Badge variant="neutral">Demo Forecast</Badge>
              </div>
              <p className="text-xs text-[#667085]">
                Predicted vs. historical meal demand across campus dinner slots
              </p>
            </div>
            <div className="flex gap-1 rounded-lg border border-[#E4E7EC] bg-[#F6F7FB] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTrendRange("3d")}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  trendRange === "3d" ? "bg-white text-[#101828] shadow-sm" : "text-[#667085]"
                }`}
              >
                3 Days
              </button>
              <button
                type="button"
                onClick={() => setTrendRange("7d")}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  trendRange === "7d" ? "bg-white text-[#101828] shadow-sm" : "text-[#667085]"
                }`}
              >
                7 Days
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#667085" }} />
                <YAxis tick={{ fontSize: 11, fill: "#667085" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="predicted_meals"
                  name="Predicted Meals"
                  stroke="#FC8019"
                  fill="#FFF3E8"
                  strokeWidth={2.5}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="historical_avg_meals"
                  name="Historical Avg"
                  stroke="#2563EB"
                  fill="#EFF6FF"
                  strokeWidth={2}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-4 lg:col-span-5">
          <div>
            <h3 className="text-base font-bold text-[#101828]">Meal Category Distribution</h3>
            <p className="text-xs text-[#667085]">
              Open campus demand clusters by dietary preference
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryDist} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#667085" }} />
                <YAxis
                  dataKey="category"
                  type="category"
                  width={105}
                  tick={{ fontSize: 11, fill: "#101828" }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Clusters" fill="#FC8019" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Priority Campus Opportunities */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#101828]">Priority Campus Opportunities</h3>
            <p className="text-xs text-[#667085]">
              Highest-volume open campus meal demands ready for tiered restaurant offers
            </p>
          </div>
          <Link to="/restaurant/demands">
            <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              View All ({demands.length})
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E4E7EC]">
          <table className="min-w-full divide-y divide-[#E4E7EC] text-left text-sm">
            <thead className="bg-[#F6F7FB]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Meal</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Campus &amp; Gate</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Quantity</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Budget</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Delivery</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Closes</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Capacity Fit</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[#667085]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] bg-white">
              {priorityOpportunities.map((d) => {
                const capPct = computeCapacityPercent(d.requested_quantity, profile.maximum_capacity);
                const withinCap = d.requested_quantity <= profile.maximum_capacity;
                return (
                  <tr key={d.demand_cluster_id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getDishImage(d.meal_title)}
                          alt={d.meal_title}
                          className="h-10 w-14 rounded-lg border border-[#E4E7EC] object-cover shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-[#101828]">{d.meal_title}</p>
                          <p className="text-xs text-[#667085]">{d.dietary_tag}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#667085]">
                      <span className="font-medium text-[#101828]">{d.collection_point_name}</span>
                      <span className="block">{d.campus_name}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#101828]">
                      {d.requested_quantity} meals
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#101828]">
                      {d.is_demo?<>{formatInrFromPaise(d.min_budget_paise)}–{formatInrFromPaise(d.max_budget_paise)}</>:"Private"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#667085]">{d.delivery_slot_label}</td>
                    <td className="px-4 py-3">
                      <Badge variant="orange">{formatCountdown(d.closes_at)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={withinCap ? "success" : "error"}>
                        {capPct}% est. req.
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => onSelectDemand(d)}>
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Kitchen Prep & Upcoming Batches */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#101828]">Kitchen Preparation Overview</h3>
            <Link to="/restaurant/kitchen" className="text-xs font-semibold text-[#C2410C] hover:underline">
              Open Kitchen →
            </Link>
          </div>
          {batches.length === 0 ? (
            <EmptyState
              icon={<ChefHat className="h-5 w-5" />}
              title="No active kitchen batches"
              description="Publish a bulk offer on an open campus demand to track preparation batches."
            />
          ) : (
            <div className="space-y-2.5">
              {batches.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#101828]">{b.offer_title}</p>
                    <p className="text-xs text-[#667085]">
                      {b.is_confirmed
                        ? `${b.locked_quantity} confirmed meals`
                        : "Provisional • Awaiting student order lock"}
                    </p>
                  </div>
                  <Badge variant={b.is_confirmed ? "success" : "neutral"}>{b.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-bold text-[#101828]">Quick Partner Actions</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/restaurant/demands"
              className="rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3.5 transition-colors hover:border-[#FC8019] hover:bg-[#FFF3E8]"
            >
              <p className="text-sm font-bold text-[#101828]">Browse 30+ Demands</p>
              <p className="mt-1 text-xs text-[#667085]">Filter by meal window, diet &amp; capacity fit.</p>
            </Link>
            <Link
              to="/restaurant/profitability"
              className="rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3.5 transition-colors hover:border-[#FC8019] hover:bg-[#FFF3E8]"
            >
              <p className="text-sm font-bold text-[#101828]">Simulate Margins</p>
              <p className="mt-1 text-xs text-[#667085]">Check contribution before overheads by tier.</p>
            </Link>
            <Link
              to="/restaurant/offers/new"
              className="rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3.5 transition-colors hover:border-[#FC8019] hover:bg-[#FFF3E8]"
            >
              <p className="text-sm font-bold text-[#101828]">Launch Tiered Offer</p>
              <p className="mt-1 text-xs text-[#667085]">5-step builder with 10–50 meal tiers.</p>
            </Link>
            <Link
              to="/restaurant/forecasting"
              className="rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3.5 transition-colors hover:border-[#FC8019] hover:bg-[#FFF3E8]"
            >
              <p className="text-sm font-bold text-[#101828]">View 7-Day Forecast</p>
              <p className="mt-1 text-xs text-[#667085]">Compare predicted vs. historical averages.</p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
