import { BarChart3 } from "lucide-react";
import { Card, EmptyState, StatCard } from "@/components";
import type { AnonymizedDemandCluster, KitchenBatchOut, OfferOut } from "@/restaurant/types";

export function AnalyticsPage({
  demands,
  offers,
  batches,
}: {
  demands: AnonymizedDemandCluster[];
  offers: OfferOut[];
  batches: KitchenBatchOut[];
}) {
  const confirmedBatches = batches.filter((b) => b.is_confirmed);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open Demo Clusters" value={demands.length} hint="Available to bid" />
        <StatCard label="Published Offers" value={offers.length} hint="Stored in PostgreSQL" />
        <StatCard
          label="Confirmed Batches"
          value={confirmedBatches.length}
          hint="Locked with student orders"
        />
      </div>

      {confirmedBatches.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Live Settlement & Conversion Analytics Awaiting Phase 02 Commitments"
          description="Once student commitments lock and simulated payments settle, real fulfillment, payout, and tier-unlock analytics will appear here without fabricated numbers."
        />
      ) : (
        <Card className="p-6">
          <p className="text-sm font-semibold text-[#101828]">
            {confirmedBatches.length} confirmed batches recorded.
          </p>
        </Card>
      )}
    </div>
  );
}
