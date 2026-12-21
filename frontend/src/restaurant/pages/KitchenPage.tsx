import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChefHat, Lock, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, EmptyState, useToast } from "@/components";
import { extractApiErrorMessage } from "@/services/apiClient";
import { restaurantService } from "@/restaurant/restaurantService";
import type { KitchenBatchOut, KitchenStatusValue } from "@/restaurant/types";

const NEXT_STATUS: Record<KitchenStatusValue, { next: KitchenStatusValue; label: string } | null> = {
  PENDING: { next: "PREPARING", label: "Start Preparing" },
  PREPARING: { next: "READY_FOR_PICKUP", label: "Mark Ready for Pickup" },
  READY_FOR_PICKUP: null,
  HANDED_OVER: null,
};

export function KitchenPage({ batches }: { batches: KitchenBatchOut[] }) {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const statusMutation = useMutation({
    mutationFn: ({ batchId, status }: { batchId: number; status: KitchenStatusValue }) =>
      restaurantService.updateKitchenStatus(batchId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant", "kitchen"] });
      pushToast({ type: "success", title: "Kitchen batch status updated" });
    },
    onError: (err) =>
      pushToast({
        type: "error",
        title: "Preparation blocked",
        description: extractApiErrorMessage(err),
      }),
  });

  if (batches.length === 0) {
    return (
      <EmptyState
        icon={<ChefHat className="h-5 w-5" />}
        title="No kitchen batches in queue"
        description="Publish an offer on a campus demand first. Preparation remains blocked until the batch is locked and confirmed."
        action={
          <Link to="/restaurant/demands">
            <Button variant="primary" size="sm">
              Explore Campus Demands
            </Button>
          </Link>
        }
      />
    );
  }

  const awaitingConfirmation = batches.filter((b) => !b.is_confirmed);
  const confirmedBatches = batches.filter((b) => b.is_confirmed);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#B45309]">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-[#101828]">Kitchen Confirmation Guard Active</p>
          <p className="mt-0.5">
            Publishing an offer does not authorize food preparation. Batches remain awaiting
            confirmation until student commitments are locked and confirmed.
          </p>
        </div>
      </div>

      {/* Confirmed Batches */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#101828]">
          Confirmed Batches ({confirmedBatches.length})
        </h2>
        {confirmedBatches.length === 0 ? (
          <Card className="p-6 text-center text-sm text-[#667085]">
            No locked &amp; confirmed batches ready for preparation yet.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {confirmedBatches.map((b) => {
              const nextAction = NEXT_STATUS[b.status];
              return (
                <Card key={b.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#101828]">{b.offer_title}</h3>
                    <Badge variant="success">{b.status}</Badge>
                  </div>
                  <p className="text-xs text-[#667085]">
                    Confirmed Quantity:{" "}
                    <strong className="text-[#101828]">{b.locked_quantity} meals</strong>
                  </p>
                  <ul className="space-y-1 rounded-xl bg-[#F6F7FB] p-3 text-xs text-[#667085]">
                    {b.prep_breakdown.map((item) => (
                      <li key={item.item_name}>
                        • {item.item_name}: {b.locked_quantity} × {item.quantity_per_meal} ={" "}
                        <strong className="text-[#101828]">
                          {item.total_required} {item.unit}
                        </strong>
                      </li>
                    ))}
                  </ul>
                  {b.status==="READY_FOR_PICKUP" && <p>Waiting for rider pickup verification.</p>}
                  {nextAction && (
                    <Button
                      size="sm"
                      isLoading={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ batchId: b.id, status: nextAction.next })}
                    >
                      {nextAction.label}
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Provisional / Awaiting Confirmation */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#101828]">
          Awaiting Confirmation ({awaitingConfirmation.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {awaitingConfirmation.map((b) => (
            <Card key={b.id} className="space-y-3 border-dashed">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#101828]">{b.offer_title}</h3>
                <Badge variant="neutral">Awaiting Lock ({b.offer_status})</Badge>
              </div>
              <p className="text-xs text-[#667085]">
                Provisional tracker — preparation blocked until order batch locks.
              </p>
              <Button variant="outline" size="sm" disabled leftIcon={<Lock className="h-3.5 w-3.5" />}>
                Preparation Locked
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
