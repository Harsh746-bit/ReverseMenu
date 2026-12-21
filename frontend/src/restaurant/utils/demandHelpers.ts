import type { AnonymizedDemandCluster, PriceTierInput } from "@/restaurant/types";

export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function formatShortIstDate(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function getMinutesUntilClose(closesAtIso: string): number {
  if (!closesAtIso) return 120;
  const diffMs = new Date(closesAtIso).getTime() - Date.now();
  return Math.round(diffMs / 60000);
}

export function formatCountdown(closesAtIso: string): string {
  const mins = getMinutesUntilClose(closesAtIso);
  if (mins <= 0) return "Expired";
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs > 0) return `${hrs}h ${rem}m left`;
  return `${rem}m left`;
}

export function computeCapacityPercent(requestedQty: number, maxCapacity: number): number {
  if (maxCapacity <= 0) return 0;
  return Number(((requestedQty / maxCapacity) * 100).toFixed(2));
}

export function getDemandBadges(
  demand: AnonymizedDemandCluster,
  maxCapacity: number,
  isSaved: boolean
): Array<{ label: string; variant: "orange" | "success" | "error" | "info" | "neutral" }> {
  const badges: Array<{ label: string; variant: "orange" | "success" | "error" | "info" | "neutral" }> = [];
  const mins = getMinutesUntilClose(demand.closes_at);
  if (mins <= 0) {
    badges.push({ label: "Expired", variant: "error" });
  } else if (mins <= 90) {
    badges.push({ label: "Closing Soon", variant: "orange" });
  }
  if (demand.participant_count >= 40) {
    badges.push({ label: "High Demand", variant: "info" });
  }
  if (maxCapacity > 0) {
    if (demand.requested_quantity <= maxCapacity) {
      badges.push({ label: "Within Capacity", variant: "success" });
    } else {
      badges.push({ label: "Exceeds Capacity", variant: "error" });
    }
  }
  if (isSaved) {
    badges.push({ label: "Saved", variant: "neutral" });
  }
  return badges;
}

export function validatePriceTiers(
  tiers: PriceTierInput[],
  maxCapacity: number
): string | null {
  if (tiers.length === 0) {
    return "At least one pricing tier is required.";
  }
  const seen = new Set<number>();
  const sorted = [...tiers].sort((a, b) => a.minimum_quantity - b.minimum_quantity);
  for (let i = 0; i < sorted.length; i += 1) {
    const t = sorted[i];
    if (!Number.isFinite(t.minimum_quantity) || t.minimum_quantity <= 0) {
      return "All tier minimum quantities must be positive.";
    }
    if (!Number.isFinite(t.unit_price_paise) || t.unit_price_paise <= 0) {
      return "All tier unit prices must be greater than ₹0.";
    }
    if (seen.has(t.minimum_quantity)) {
      return `Duplicate tier threshold: ${t.minimum_quantity} meals.`;
    }
    seen.add(t.minimum_quantity);
    if (t.minimum_quantity > maxCapacity) {
      return `Tier threshold ${t.minimum_quantity} exceeds maximum capacity (${maxCapacity}).`;
    }
    if (i > 0 && t.unit_price_paise >= sorted[i - 1].unit_price_paise) {
      return "Unit prices must strictly decrease as minimum meal quantities increase.";
    }
  }
  return null;
}
