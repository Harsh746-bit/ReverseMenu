import { useEffect } from "react";
import { AlertTriangle, Bookmark, Clock, MapPin, Users, X } from "lucide-react";
import { Badge, Button } from "@/components";
import { FALLBACK_DISH_IMAGE, getDishImage } from "@/restaurant/assets/foodImages";
import type { AnonymizedDemandCluster } from "@/restaurant/types";
import {
  computeCapacityPercent,
  formatCountdown,
  getDemandBadges,
} from "@/restaurant/utils/demandHelpers";
import { formatInrFromPaise } from "@/utils/format";

export function DemandDetailDrawer({
  demand,
  maxCapacity,
  isSaved,
  onClose,
  onToggleSave,
  onCreateOffer,
}: {
  demand: AnonymizedDemandCluster | null;
  maxCapacity: number;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: number) => void;
  onCreateOffer: (demand: AnonymizedDemandCluster) => void;
}) {
  useEffect(() => {
    if (!demand) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demand, onClose]);

  if (!demand) return null;

  const capPct = computeCapacityPercent(demand.requested_quantity, maxCapacity);
  const visualCapPct = Math.min(100, capPct);
  const shortfall = Math.max(0, demand.requested_quantity - maxCapacity);
  const exceedsCapacity = maxCapacity > 0 && shortfall > 0;
  const barColor =
    capPct > 100 ? "bg-[#DC2626]" : capPct >= 85 ? "bg-[#B45309]" : "bg-[#047857]";
  const badges = getDemandBadges(demand, maxCapacity, isSaved);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Campus Demand #{demand.demand_cluster_id}
            </p>
            <h2 className="text-base font-bold text-[#101828]">{demand.meal_title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demand details"
            className="rounded-lg p-1.5 text-[#667085] hover:bg-zinc-100 hover:text-[#101828]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <img
            src={getDishImage(demand.meal_title)}
            alt={demand.meal_title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_DISH_IMAGE;
            }}
            className="h-48 w-full rounded-2xl border border-[#E4E7EC] object-cover"
          />

          <div className="flex flex-wrap gap-1.5">
            {demand.is_demo && <Badge variant="neutral">Demo Demand</Badge>}
            <Badge variant="orange">{demand.dietary_tag}</Badge>
            <Badge variant="info">{demand.meal_window}</Badge>
            {badges.map((b) => (
              <Badge key={b.label} variant={b.variant}>
                {b.label}
              </Badge>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] p-4 text-sm">
            <div>
              <p className="text-xs text-[#667085]">Campus &amp; Drop Point</p>
              <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#101828]">
                <MapPin className="h-3.5 w-3.5 text-[#FC8019]" />
                {demand.collection_point_name}
              </p>
              <p className="text-xs text-[#667085]">{demand.campus_name}</p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">Delivery Window</p>
              <p className="mt-0.5 font-semibold text-[#101828]">{demand.delivery_slot_label}</p>
              <p className="flex items-center gap-1 text-xs text-[#C2410C]">
                <Clock className="h-3 w-3" />
                {formatCountdown(demand.closes_at)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">Student Interest</p>
              <p className="mt-0.5 flex items-center gap-1 font-bold text-[#101828]">
                <Users className="h-3.5 w-3.5 text-[#FC8019]" />
                {demand.participant_count} students ({demand.requested_quantity} meals)
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">Aggregate Budget Band</p>
              <p className="mt-0.5 font-bold text-[#101828]">
                {demand.is_demo?<>{formatInrFromPaise(demand.min_budget_paise)} –{" "}
                {formatInrFromPaise(demand.max_budget_paise)}</>:"Private"} / meal
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#101828]">Required Meal Composition</h3>
            <ul className="grid grid-cols-2 gap-2">
              {demand.required_items.map((item) => (
                <li
                  key={item}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-xs font-medium text-[#101828]"
                >
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E4E7EC] p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#101828]">Kitchen Capacity Compatibility</span>
              <span className={exceedsCapacity ? "text-[#DC2626]" : "text-[#047857]"}>
                Required capacity: {capPct}%
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200"
              role="progressbar"
              aria-valuenow={visualCapPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${visualCapPct}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#667085]">
              <span>
                Requested meals: <strong className="text-[#101828]">{demand.requested_quantity}</strong>
              </span>
              <span>
                Maximum capacity: <strong className="text-[#101828]">{maxCapacity}</strong>
              </span>
              <span>
                Required capacity: <strong className="text-[#101828]">{capPct}%</strong>
              </span>
              {exceedsCapacity && (
                <span className="text-[#DC2626]">
                  Capacity shortfall: <strong>{shortfall} meals</strong>
                </span>
              )}
            </div>
            {exceedsCapacity && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-[#DC2626]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Demand ({demand.requested_quantity} meals) exceeds your maximum capacity ({maxCapacity} meals) by{" "}
                  <strong>{shortfall} meals</strong>. You can still save this opportunity or publish a
                  partial-fulfillment offer capped at {maxCapacity} meals.
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E7EC] px-5 py-4">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Back to Marketplace
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Bookmark className="h-4 w-4" />}
              onClick={() => onToggleSave(demand.demand_cluster_id)}
            >
              {isSaved ? "Saved" : "Save"}
            </Button>
            <Button variant="primary" size="sm" onClick={() => onCreateOffer(demand)}>
              Create Offer
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
