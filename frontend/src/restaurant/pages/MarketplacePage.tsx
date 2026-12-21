import { useMemo, useState } from "react";
import { LayoutGrid, List, RotateCcw, Search, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Select,
} from "@/components";
import { DemandCard } from "@/restaurant/components/DemandCard";
import type { AnonymizedDemandCluster } from "@/restaurant/types";
import {
  computeCapacityPercent,
  formatCountdown,
  getMinutesUntilClose,
} from "@/restaurant/utils/demandHelpers";
import { formatInrFromPaise } from "@/utils/format";

type SortKey =
  | "highest_demand"
  | "lowest_demand"
  | "highest_budget"
  | "lowest_budget"
  | "earliest_delivery"
  | "closing_soon"
  | "best_capacity_fit";

const PAGE_SIZE = 9;

export function MarketplacePage({
  demands,
  maxCapacity,
  isSaved,
  onToggleSave,
  onViewDetails,
  onCreateOffer,
  initialSearch = "",
}: {
  demands: AnonymizedDemandCluster[];
  maxCapacity: number;
  isSaved: (id: number) => boolean;
  onToggleSave: (id: number) => void;
  onViewDetails: (demand: AnonymizedDemandCluster) => void;
  onCreateOffer: (demand: AnonymizedDemandCluster) => void;
  initialSearch?: string;
}) {
  const [source,setSource]=useState("all")
  const [search, setSearch] = useState(initialSearch);
  const [dietFilter, setDietFilter] = useState("");
  const [windowFilter, setWindowFilter] = useState("");
  const [collectionPointFilter, setCollectionPointFilter] = useState("");
  const [minQty, setMinQty] = useState("");
  const [maxBudgetRupees, setMaxBudgetRupees] = useState("");
  const [closingSoonOnly, setClosingSoonOnly] = useState(false);
  const [withinCapacityOnly, setWithinCapacityOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("highest_demand");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [page, setPage] = useState(1);

  const collectionPoints = useMemo(
    () => Array.from(new Set(demands.map((d) => d.collection_point_name))),
    [demands]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minQ = Number(minQty) || 0;
    const maxBudgetPaise = maxBudgetRupees ? Math.round(Number(maxBudgetRupees) * 100) : 0;

    const list = demands.filter((d) => {
      if(source!=="all" && d.is_demo!==(source==="demo"))return false
      if (q) {
        const hay = `${d.meal_title} ${d.campus_name} ${d.dietary_tag} ${d.required_items.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (dietFilter && d.dietary_tag !== dietFilter) return false;
      if (windowFilter && d.meal_window !== windowFilter) return false;
      if (collectionPointFilter && d.collection_point_name !== collectionPointFilter) return false;
      if (minQ > 0 && d.requested_quantity < minQ) return false;
      if (maxBudgetPaise > 0 && d.max_budget_paise > maxBudgetPaise) return false;
      if (closingSoonOnly && getMinutesUntilClose(d.closes_at) > 90) return false;
      if (withinCapacityOnly && d.requested_quantity > maxCapacity) return false;
      if (savedOnly && !isSaved(d.demand_cluster_id)) return false;
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "highest_demand":
          return b.participant_count - a.participant_count;
        case "lowest_demand":
          return a.participant_count - b.participant_count;
        case "highest_budget":
          return b.max_budget_paise - a.max_budget_paise;
        case "lowest_budget":
          return a.min_budget_paise - b.min_budget_paise;
        case "earliest_delivery":
          return a.delivery_slot_label.localeCompare(b.delivery_slot_label);
        case "closing_soon":
          return getMinutesUntilClose(a.closes_at) - getMinutesUntilClose(b.closes_at);
        case "best_capacity_fit":
          return (
            Math.abs(maxCapacity - a.requested_quantity) -
            Math.abs(maxCapacity - b.requested_quantity)
          );
        default:
          return 0;
      }
    });

    return list;
  }, [
    demands,source,
    search,
    dietFilter,
    windowFilter,
    collectionPointFilter,
    minQty,
    maxBudgetRupees,
    closingSoonOnly,
    withinCapacityOnly,
    savedOnly,
    sortBy,
    maxCapacity,
    isSaved,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setSource("all");setSearch("");
    setDietFilter("");
    setWindowFilter("");
    setCollectionPointFilter("");
    setMinQty("");
    setMaxBudgetRupees("");
    setClosingSoonOnly(false);
    setWithinCapacityOnly(false);
    setSavedOnly(false);
    setPage(1);
  };

  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (dietFilter) activeChips.push({ label: `Diet: ${dietFilter}`, clear: () => setDietFilter("") });
  if (windowFilter) activeChips.push({ label: `Window: ${windowFilter}`, clear: () => setWindowFilter("") });
  if (collectionPointFilter)
    activeChips.push({
      label: `Gate: ${collectionPointFilter}`,
      clear: () => setCollectionPointFilter(""),
    });
  if (minQty) activeChips.push({ label: `Min ${minQty} meals`, clear: () => setMinQty("") });
  if (maxBudgetRupees)
    activeChips.push({ label: `Max ₹${maxBudgetRupees}`, clear: () => setMaxBudgetRupees("") });
  if (closingSoonOnly)
    activeChips.push({ label: "Closing Soon", clear: () => setClosingSoonOnly(false) });
  if (withinCapacityOnly)
    activeChips.push({ label: "Within Capacity", clear: () => setWithinCapacityOnly(false) });
  if (savedOnly) activeChips.push({ label: "Saved Only", clear: () => setSavedOnly(false) });

  return (
    <div className="space-y-5">
      <label className="text-sm font-semibold">Demand source <select className="rounded-lg border p-2" value={source} onChange={e=>setSource(e.target.value)}><option value="all">All requests</option><option value="live">Students only</option><option value="demo">Demo only</option></select></label>
      <Card className="space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search dish, campus, or required items..."
              aria-label="Search campus demands"
              className="h-11 w-full rounded-xl border border-[#E4E7EC] bg-white pl-9 pr-3 text-sm text-[#101828] placeholder:text-[#667085] focus:border-[#FC8019] focus:outline-none focus:ring-2 focus:ring-[#FC8019]/20"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by dietary preference"
              value={dietFilter}
              onChange={(e) => {
                setDietFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { label: "All Diets", value: "" },
                { label: "Vegetarian", value: "Vegetarian" },
                { label: "Non-Vegetarian", value: "Non-Vegetarian" },
                { label: "Jain", value: "Jain" },
                { label: "Vegan", value: "Vegan" },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by meal window"
              value={windowFilter}
              onChange={(e) => {
                setWindowFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { label: "All Windows", value: "" },
                { label: "Breakfast", value: "Breakfast" },
                { label: "Lunch", value: "Lunch" },
                { label: "Dinner", value: "Dinner" },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by collection point"
              value={collectionPointFilter}
              onChange={(e) => {
                setCollectionPointFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { label: "All Gates", value: "" },
                ...collectionPoints.map((cp) => ({ label: cp, value: cp })),
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Sort campus demands"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="whitespace-nowrap"
              options={[
                { label: "Highest Demand", value: "highest_demand" },
                { label: "Lowest Demand", value: "lowest_demand" },
                { label: "Highest Budget", value: "highest_budget" },
                { label: "Lowest Budget", value: "lowest_budget" },
                { label: "Earliest Delivery", value: "earliest_delivery" },
                { label: "Closing Soon", value: "closing_soon" },
                { label: "Best Capacity Fit", value: "best_capacity_fit" },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E7EC] pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-28">
              <Input
                type="number"
                placeholder="Min qty"
                aria-label="Minimum quantity"
                value={minQty}
                onChange={(e) => {
                  setMinQty(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
            <div className="w-32">
              <Input
                type="number"
                placeholder="Max ₹/meal"
                aria-label="Maximum target budget"
                value={maxBudgetRupees}
                onChange={(e) => {
                  setMaxBudgetRupees(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101828] cursor-pointer">
              <input
                type="checkbox"
                checked={closingSoonOnly}
                onChange={(e) => {
                  setClosingSoonOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#FC8019]"
              />
              Closing Soon
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101828] cursor-pointer">
              <input
                type="checkbox"
                checked={withinCapacityOnly}
                onChange={(e) => {
                  setWithinCapacityOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#FC8019]"
              />
              Within Capacity
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101828] cursor-pointer">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(e) => {
                  setSavedOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#FC8019]"
              />
              Saved Only
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#667085]">
              {filtered.length} {filtered.length === 1 ? "result" : "results"}
            </span>
            {(activeChips.length > 0 || search) && (
              <Button variant="ghost" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={resetFilters}>
                Reset
              </Button>
            )}
            <div className="flex rounded-lg border border-[#E4E7EC] bg-[#F6F7FB] p-0.5">
              <button
                type="button"
                aria-label="Card view"
                onClick={() => setViewMode("cards")}
                className={`rounded-md p-1.5 ${
                  viewMode === "cards" ? "bg-white text-[#101828] shadow-sm" : "text-[#667085]"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode("table")}
                className={`rounded-md p-1.5 ${
                  viewMode === "table" ? "bg-white text-[#101828] shadow-sm" : "text-[#667085]"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full border border-[#FC8019]/30 bg-[#FFF3E8] px-2.5 py-0.5 text-xs font-semibold text-[#C2410C]"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Results */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No campus demands match your filters"
          description="Try clearing some dietary, budget, or capacity filters to see all available opportunities."
          action={
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          }
        />
      ) : viewMode === "cards" ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((d) => (
            <DemandCard
              key={d.demand_cluster_id}
              demand={d}
              maxCapacity={maxCapacity}
              isSaved={isSaved(d.demand_cluster_id)}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
              onCreateOffer={onCreateOffer}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E4E7EC] bg-white">
          <table className="min-w-full divide-y divide-[#E4E7EC] text-left text-sm">
            <thead className="bg-[#F6F7FB]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Meal</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Diet</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Gate</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Meals</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Budget</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Closes</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-[#667085]">Est. Capacity</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[#667085]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {paginated.map((d) => {
                const capPct = computeCapacityPercent(d.requested_quantity, maxCapacity);
                return (
                  <tr key={d.demand_cluster_id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-semibold text-[#101828]">{d.meal_title}</td>
                    <td className="px-4 py-3">
                      <Badge variant="orange">{d.dietary_tag}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#667085]">{d.collection_point_name}</td>
                    <td className="px-4 py-3 font-semibold text-[#101828]">{d.requested_quantity}</td>
                    <td className="px-4 py-3 text-xs">
                      {d.is_demo?<>{formatInrFromPaise(d.min_budget_paise)}–{formatInrFromPaise(d.max_budget_paise)}</>:"Private"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#C2410C]">{formatCountdown(d.closes_at)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{capPct}%</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => onViewDetails(d)}>
                        Details
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => onCreateOffer(d)}>
                        Offer
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
