import { Bell, CheckCheck } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components";
import type { RestaurantNotificationItem } from "@/restaurant/types";
import { formatDateTimeIst } from "@/utils/format";

export function NotificationsPage({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}: {
  notifications: RestaurantNotificationItem[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={<Bell className="h-5 w-5" />}
        title="All caught up"
        description="No pending demand expiry, capacity, or kitchen notifications."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#667085]">
          <strong className="text-[#101828]">{unreadCount}</strong> unread notifications
        </p>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CheckCheck className="h-4 w-4" />}
            onClick={onMarkAllRead}
          >
            Mark All Read
          </Button>
        )}
      </div>

      <div className="space-y-2.5">
        {notifications.map((item) => (
          <Card
            key={item.id}
            className={`flex flex-col justify-between gap-3 sm:flex-row sm:items-center ${
              item.is_read ? "opacity-75" : "border-[#FC8019]/40 bg-[#FFF3E8]/30"
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[#101828]">{item.title}</h3>
                {item.is_simulated && <Badge variant="neutral">Simulated Event</Badge>}
                {!item.is_read && <Badge variant="orange">Unread</Badge>}
              </div>
              <p className="text-xs text-[#667085]">{item.description}</p>
              <p className="text-[11px] text-[#667085]">{formatDateTimeIst(item.created_at)}</p>
            </div>
            {!item.is_read && (
              <Button variant="ghost" size="sm" onClick={() => onMarkRead(item.id)}>
                Mark Read
              </Button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
