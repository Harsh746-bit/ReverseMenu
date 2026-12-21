import { money } from "@/services/market";
import { BarChart3 } from "lucide-react";
import { Card, EmptyState, StatCard } from "@/components";
import type {
  AnonymizedDemandCluster,
  KitchenBatchOut,
  OfferOut,
} from "@/restaurant/types";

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
        <StatCard
          label="Open requests"
          value={demands.length}
          hint="Available to bid"
        />
        <StatCard
          label="Published Offers"
          value={offers.length}
          hint="Stored in PostgreSQL"
        />
        <StatCard
          label="Confirmed Batches"
          value={confirmedBatches.length}
          hint="Locked with student orders"
        />
      </div>

      {confirmedBatches.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No paid batches yet"
          description="After checkout, review meal counts and simulated settlement totals here."
        />
      ) : (
        <Card className="p-6">
          <p className="text-sm font-semibold text-[#101828]">
            {confirmedBatches.length} confirmed batches recorded.
          </p>
          {confirmedBatches.map((b) => (
            <div key={b.id} className="border-t py-4">
              <strong>
                #{b.offer_id} · {b.offer_title} · {b.locked_quantity} meals
              </strong>
              <p>
                {b.payout_paise == null
                  ? "Awaiting settlement"
                  : "Gross " +
                    money(b.gross_paise ?? 0) +
                    " · Payout " +
                    money(b.payout_paise) +
                    " · Contribution " +
                    money(b.contribution_paise ?? 0)}
              </p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
