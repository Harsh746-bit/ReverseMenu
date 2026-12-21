import { useCallback, useMemo, useState } from "react";
import type {
  AnonymizedDemandCluster,
  KitchenBatchOut,
  OfferOut,
  RestaurantNotificationItem,
} from "@/restaurant/types";
import { getMinutesUntilClose } from "@/restaurant/utils/demandHelpers";

export function useRestaurantNotifications({
  demands,
  offers,
  batches,
  savedIds,
  maxCapacity,
}: {
  demands: AnonymizedDemandCluster[];
  offers: OfferOut[];
  batches: KitchenBatchOut[];
  savedIds: number[];
  maxCapacity: number;
}) {
  const [readIds, setReadIds] = useState<string[]>([]);

  const notifications = useMemo<RestaurantNotificationItem[]>(() => {
    const items: RestaurantNotificationItem[] = [];

    for (const d of demands) {
      const minsLeft = getMinutesUntilClose(d.closes_at);
      if (minsLeft > 0 && minsLeft <= 90) {
        items.push({
          id: `closing-${d.demand_cluster_id}`,
          title: `Closing soon: ${d.meal_title}`,
          description: `${d.participant_count} students at ${d.collection_point_name} (${minsLeft}m left).`,
          category: savedIds.includes(d.demand_cluster_id) ? "saved_expiry" : "closing_soon",
          is_simulated: d.is_demo,
          is_read: readIds.includes(`closing-${d.demand_cluster_id}`),
          created_at: d.closes_at,
        });
      }
      if (d.requested_quantity > maxCapacity && maxCapacity > 0) {
        items.push({
          id: `cap-${d.demand_cluster_id}`,
          title: `Capacity warning: ${d.meal_title}`,
          description: `Requested ${d.requested_quantity} meals exceeds your ${maxCapacity}-meal capacity.`,
          category: "capacity_warning",
          is_simulated: d.is_demo,
          is_read: readIds.includes(`cap-${d.demand_cluster_id}`),
          created_at: d.closes_at,
        });
      }
    }

    for (const o of offers) {
      items.push({
        id: `offer-${o.id}`,
        title: `Offer published: ${o.title}`,
        description: `Status: ${o.status} • Capacity ${o.maximum_capacity} meals • ${o.tiers.length} pricing tiers.`,
        category: "offer_published",
        is_simulated: o.is_demo,
        is_read: readIds.includes(`offer-${o.id}`),
        created_at: o.created_at,
      });
    }

    for (const b of batches) {
      items.push({
        id: `kitchen-${b.id}-${b.status}`,
        title: `Kitchen batch: ${b.offer_title}`,
        description: b.is_confirmed
          ? `Confirmed ${b.locked_quantity} meals • Status: ${b.status}.`
          : `Provisional batch awaiting student order lock (${b.status}).`,
        category: "kitchen_update",
        is_simulated: false,
        is_read: readIds.includes(`kitchen-${b.id}-${b.status}`),
        created_at: b.updated_at,
      });
    }

    return items.slice(0, 15);
  }, [demands, offers, batches, savedIds, maxCapacity, readIds]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const markAllRead = useCallback(() => {
    setReadIds(notifications.map((n) => n.id));
  }, [notifications]);

  return { notifications, unreadCount, markAsRead, markAllRead };
}
