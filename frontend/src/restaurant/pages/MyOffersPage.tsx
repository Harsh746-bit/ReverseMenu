import { useState } from "react";
import { Link } from "react-router-dom";
import { read, money } from "@/services/market";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit3, PlusSquare, Tag } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  useToast,
} from "@/components";
import { extractApiErrorMessage } from "@/services/apiClient";
import { restaurantService } from "@/restaurant/restaurantService";
import type { OfferOut } from "@/restaurant/types";
import { formatDateTimeIst, formatInrFromPaise } from "@/utils/format";

function LivePrice({ id }: { id: number }) {
  const q = useQuery({
    queryKey: ["restaurant", "price", id],
    queryFn: () =>
      read<{
        eligible_meals: number;
        waiting_meals: number;
        current_unit_price_paise: number | null;
      }>("/pricing/" + id),
  });
  return (
    <p className="text-sm font-semibold">
      {q.data
        ? money(q.data.current_unit_price_paise) +
          " · " +
          q.data.eligible_meals +
          " eligible · " +
          q.data.waiting_meals +
          " waiting"
        : q.error
          ? "Price unavailable"
          : "Checking price…"}
    </p>
  );
}

export function MyOffersPage({ offers }: { offers: OfferOut[] }) {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [editingOffer, setEditingOffer] = useState<OfferOut | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrep, setEditPrep] = useState("");

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      title,
      prep,
    }: {
      id: number;
      title: string;
      prep: number;
    }) => restaurantService.updateOffer(id, { title, prep_time_minutes: prep }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["restaurant", "offers"],
      });
      setEditingOffer(null);
      pushToast({ type: "success", title: "Offer updated" });
    },
    onError: (err) =>
      pushToast({
        type: "error",
        title: "Update failed",
        description: extractApiErrorMessage(err),
      }),
  });

  if (offers.length === 0) {
    return (
      <EmptyState
        icon={<Tag className="h-5 w-5" />}
        title="No published offers yet"
        description="Create a volume-tiered offer from an open campus demand to start receiving student commitments."
        action={
          <Link to="/restaurant/offers/new">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusSquare className="h-4 w-4" />}
            >
              Create Offer
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#667085]">
          Showing <strong className="text-[#101828]">{offers.length}</strong>{" "}
          restaurant-owned offers
        </p>
        <Link to="/restaurant/offers/new">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusSquare className="h-4 w-4" />}
          >
            New Offer
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {offers.map((offer) => {
          const isLocked =
            offer.status === "LOCKED" || offer.status === "COMPLETED";
          return (
            <Card key={offer.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#101828]">
                      {offer.title}
                    </h3>
                    <Badge variant={isLocked ? "info" : "success"}>
                      {offer.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    {offer.demand_cluster_id
                      ? `Linked to Demand #${offer.demand_cluster_id}`
                      : "Standalone Offer"}{" "}
                    • Capacity {offer.maximum_capacity} • Prep{" "}
                    {offer.prep_time_minutes}m
                  </p>
                </div>
                {!isLocked && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingOffer(offer);
                      setEditTitle(offer.title);
                      setEditPrep(String(offer.prep_time_minutes));
                    }}
                  >
                    Edit
                  </Button>
                )}
              </div>

              <LivePrice id={offer.id} />
              <div className="flex flex-wrap gap-1.5">
                {offer.tiers.map((tier) => (
                  <Badge key={tier.id} variant="orange">
                    {tier.minimum_quantity}+ →{" "}
                    {formatInrFromPaise(tier.unit_price_paise)}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2.5 text-xs text-[#667085]">
                <span>Closes: {formatDateTimeIst(offer.closes_at)}</span>
                <span>Created: {formatDateTimeIst(offer.created_at)}</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        isOpen={Boolean(editingOffer)}
        onClose={() => setEditingOffer(null)}
        title="Edit Open Offer"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingOffer(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={updateMutation.isPending}
              onClick={() => {
                if (!editingOffer) return;
                updateMutation.mutate({
                  id: editingOffer.id,
                  title: editTitle,
                  prep: Number(editPrep) || editingOffer.prep_time_minutes,
                });
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Offer Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Input
            label="Preparation Time (mins)"
            type="number"
            value={editPrep}
            onChange={(e) => setEditPrep(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
