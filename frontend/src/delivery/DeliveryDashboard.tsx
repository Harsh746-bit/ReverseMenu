import { useState } from "react";
import { Bike, LogOut, MapPin, PackageCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profileService";
import { extractApiErrorMessage } from "@/services/apiClient";
import { read, useRoom, useAction, money } from "@/services/market";
import { LoadingSkeleton, ErrorState } from "@/components";
import { SwitchDemoRoleButton } from "@/shared/DemoPortal";
import "@/admin/operations.css";

type Trip = {
  id: number;
  batch_id: number;
  sequence: number;
  status: string;
  pickup: string;
  destination: string;
  quantity: number;
  title: string;
  start: string;
  end: string;
  parcels?: { id: number; quantity: number; collected: boolean }[];
  simulation_code: string | null;
  earnings_paise: number;
  demo: boolean;
  expires: string | null;
};
const next: Record<string, [string, string]> = {
  AVAILABLE: ["ACCEPTED", "Accept trip"],
  ASSIGNED: ["ACCEPTED", "Accept trip"],
  ACCEPTED: ["ARRIVED_AT_RESTAURANT", "Arrived at restaurant"],
  ARRIVED_AT_RESTAURANT: ["PICKED_UP", "Confirm pickup"],
  PICKED_UP: ["OUT_FOR_DELIVERY", "Start delivery"],
  OUT_FOR_DELIVERY: ["ARRIVED_AT_CAMPUS", "Arrived at campus"],
  ARRIVED_AT_CAMPUS: ["DELIVERED", "Verify handover"],
};
function TripCard({ trip: t }: { trip: Trip }) {
  const action = useAction("delivery");
  const perform = (status: string, extra = {}) =>
    action.mutate({
      url: "/deliveries/trips/" + t.id,
      body: { status, ...extra },
    });
  const step = next[t.status];
  return (
    <section className="surface space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="state">{t.status.replaceAll("_", " ")}</span>
        <small>
          Batch #{t.batch_id} · Trip {t.sequence}
        </small>
      </div>
      <h2>
        {t.quantity} × {t.title}
      </h2>
      <div className="space-y-4 rounded-xl bg-slate-50 p-4">
        <div className="flex gap-3">
          <Bike className="shrink-0 text-orange-700" />
          <div>
            <small>Restaurant pickup</small>
            {t.pickup}
          </div>
        </div>
        <div className="flex gap-3">
          <MapPin className="shrink-0 text-emerald-700" />
          <div>
            <small>Campus handover</small>
            {t.destination}
            <p className="mt-1 text-xs text-slate-600">
              {new Date(t.start).toLocaleString("en-IN")} –{" "}
              {new Date(t.end).toLocaleTimeString("en-IN")}
            </p>
          </div>
        </div>
      </div>
      {step ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              step[0] !== "PICKED_UP" ||
              confirm("Confirm package count and pickup?")
            )
              perform(step[0], {
                quantity: Number(f.get("quantity")),
                ...(f.has("parcel")
                  ? { parcel_id: Number(f.get("parcel")) }
                  : {}),
                code: String(f.get("code") || ""),
              });
          }}
        >
          <fieldset className="space-y-3" disabled={action.isPending}>
            {t.status === "ARRIVED_AT_RESTAURANT" && (
              <label>
                Meals collected
                <input required type="number" name="quantity" min={1} />
              </label>
            )}
            {t.status === "ARRIVED_AT_CAMPUS" && (
              <>
                <label>
                  {t.parcels?.length ? (
                    <select required name="parcel" aria-label="Parcel">
                      {t.parcels
                        .filter((x) => !x.collected)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            Parcel #{x.id} · {x.quantity} meals
                          </option>
                        ))}
                    </select>
                  ) : null}
                  Handover code
                  <input
                    required
                    name="code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                  />
                </label>
                <p>
                  {t.simulation_code && "Simulation code " + t.simulation_code}{" "}
                  · Three attempts · Expires{" "}
                  {t.expires && new Date(t.expires).toLocaleTimeString()}
                </p>
                <button type="button" onClick={() => perform("REISSUE")}>
                  Renew after expiry
                </button>
              </>
            )}
            <button className="primary w-full">{step[1]}</button>
            {["ASSIGNED", "ACCEPTED", "ARRIVED_AT_RESTAURANT"].includes(
              t.status,
            ) && (
              <button
                type="button"
                className="w-full"
                onClick={() => {
                  if (confirm("Return this trip to the available list?"))
                    perform("REJECT");
                }}
              >
                Reject trip
              </button>
            )}
          </fieldset>
        </form>
      ) : (
        <p>Simulated earnings · {money(t.earnings_paise)}</p>
      )}
    </section>
  );
}
export function DeliveryDashboard() {
  const { user, logout } = useAuth();
  const [tab, set] = useState("Current");
  useRoom("delivery");
  const action = useAction("delivery");
  const q = useQuery({
    queryKey: ["delivery", user?.id],
    queryFn: async () => ({
      profile: await profileService.getDeliveryProfile(),
      trips: await read<Trip[]>("/deliveries/trips"),
    }),
    refetchInterval: 15000,
  });
  if (q.error)
    return (
      <ErrorState
        message={extractApiErrorMessage(q.error)}
        onRetry={() => void q.refetch()}
      />
    );
  if (!q.data) return <LoadingSkeleton className="h-80" />;
  const { profile, trips } = q.data;
  const available = profile.availability_status === "AVAILABLE";
  const list = trips.filter(
    (t) =>
      tab ===
      (t.status === "DELIVERED"
        ? "History"
        : t.status === "AVAILABLE"
          ? "Available"
          : "Current"),
  );
  return (
    <div className="ops min-h-dvh bg-[#F6F7FB]">
      <header className="bg-[#101828] text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <b className="flex items-center gap-2">
            <Bike color="#fc8019" />
            ReverseMenu · Rider
          </b>
          <div className="flex items-center gap-2">
            <SwitchDemoRoleButton />
            <button onClick={() => void logout()}>
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <small>{profile.is_demo ? "Demo rider" : "Delivery partner"}</small>
            <h1>{profile.full_name}</h1>
            {profile.vehicle_type} · Up to {profile.maximum_meal_capacity} meals
          </div>
          <button
            className={available ? "" : "primary"}
            disabled={action.isPending}
            onClick={() =>
              action.mutate({
                url: "/deliveries/availability?available=" + !available,
              })
            }
          >
            {available ? "Go offline" : "Go online"}
          </button>
        </section>
        <section className="metrics">
          <div>
            <small>Completed trips</small>
            <strong>
              {trips.filter((t) => t.status === "DELIVERED").length}
            </strong>
          </div>
          <div>
            <small>Demo earnings</small>
            <strong>
              {money(trips.reduce((n, t) => n + t.earnings_paise, 0))}
            </strong>
          </div>
        </section>
        <div className="flex gap-1">
          {["Current", "Available", "History"].map((s) => (
            <button
              key={s}
              onClick={() => set(s)}
              className={tab === s ? "primary" : ""}
            >
              {s}
            </button>
          ))}
        </div>
        {!list.length && (
          <section className="surface text-center">
            <PackageCheck className="mx-auto my-3 text-orange-700" />
            <h2>
              {tab === "Current"
                ? "No active trip"
                : tab === "History"
                  ? "No completed trips"
                  : "No trips available"}
            </h2>
            <p className="my-3">
              {available
                ? "New assignments appear here automatically."
                : "Go online to accept trips."}
            </p>
          </section>
        )}
        {list.map((t) => (
          <TripCard key={t.id} trip={t} />
        ))}
      </main>
    </div>
  );
}
