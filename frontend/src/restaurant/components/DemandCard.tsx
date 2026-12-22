import { Bookmark, Clock, MapPin, Users } from "lucide-react";
import { Badge, Button, Card } from "@/components";
import { FALLBACK_DISH_IMAGE, getDishImage } from "@/restaurant/assets/foodImages";
import type { AnonymizedDemandCluster } from "@/restaurant/types";
import {
  computeCapacityPercent,
  formatCountdown,
  getDemandBadges,
} from "@/restaurant/utils/demandHelpers";
import { formatInrFromPaise } from "@/utils/format";

export function DemandCard({
  demand,
  maxCapacity,
  isSaved,
  onToggleSave,
  onViewDetails,
  onCreateOffer,
}: {
  demand: AnonymizedDemandCluster;
  maxCapacity: number;
  isSaved: boolean;
  onToggleSave: (id: number) => void;
  onViewDetails: (demand: AnonymizedDemandCluster) => void;
  onCreateOffer: (demand: AnonymizedDemandCluster) => void;
}) {
  const capPct = computeCapacityPercent(demand.requested_quantity, maxCapacity);
  const badges = getDemandBadges(demand, maxCapacity, isSaved);
  const isVeg = demand.dietary_tag !== "Non-Vegetarian";

  return (
    <Card className="group flex flex-col overflow-hidden border-[#E4E7EC] p-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F6F7FB]">
        <img
          src={getDishImage(demand.meal_title)}
          alt={`${demand.meal_title} — ${demand.is_demo ? "Demo" : "Students"} · ${demand.dietary_tag}`}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_DISH_IMAGE;
          }}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#101828] shadow-sm"
            title={demand.dietary_tag}
          >
            <span
              className={`h-2 w-2 rounded-full ${isVeg ? "bg-[#047857]" : "bg-[#DC2626]"}`}
            />
            {demand.dietary_tag}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onToggleSave(demand.demand_cluster_id)}
          aria-label={isSaved ? "Unsave demand" : "Save demand"}
          className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition-colors ${
            isSaved
              ? "bg-[#FC8019] text-white"
              : "bg-white/95 text-[#667085] hover:text-[#101828]"
          }`}
        >
          <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
        </button>
        <div className="absolute bottom-2.5 left-3">
          <Badge variant="neutral" className="bg-white/95 text-[#101828] shadow-sm">
            <Clock className="h-3 w-3 text-[#FC8019]" />
            {formatCountdown(demand.closes_at)}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {badges.slice(0, 2).map((b) => (
              <Badge key={b.label} variant={b.variant}>
                {b.label}
              </Badge>
            ))}
          </div>

          <h3 className="line-clamp-1 text-base font-bold leading-snug text-[#101828]">
            {demand.meal_title}
          </h3>

          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-3">
            <div>
              <span className="block text-[11px] font-medium text-[#667085]">Requested Qty</span>
              <span className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#101828]">
                <Users className="h-3.5 w-3.5 text-[#FC8019]" />
                {demand.requested_quantity} meals
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#667085]">Budget / Meal</span>
              <span className="mt-0.5 block text-sm font-extrabold text-[#101828]">
                {demand.is_demo?<>{formatInrFromPaise(demand.min_budget_paise)}–{formatInrFromPaise(demand.max_budget_paise)}</>:"Private"}
              </span>
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-[#667085]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
            <span className="truncate">
              {demand.collection_point_name} • {demand.delivery_slot_label}
            </span>
          </p>

          <p className="line-clamp-1 text-xs text-[#667085]">
            <strong className="text-[#101828]">Items:</strong> {demand.required_items.join(", ")}
          </p>

          <p className="text-[11px] font-medium text-[#667085]">
            Est. required capacity:{" "}
            <span className={capPct > 100 ? "font-bold text-[#DC2626]" : "font-bold text-[#047857]"}>
              {demand.requested_quantity} / {maxCapacity} meals ({capPct}%)
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 border-t border-[#E4E7EC] pt-3">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onViewDetails(demand)}
          >
            View Details
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => onCreateOffer(demand)}
          >
            Create Offer
          </Button>
        </div>
      </div>
    </Card>
  );
}
