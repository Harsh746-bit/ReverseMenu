import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient, extractApiErrorMessage } from "@/services/apiClient";
import { money, useAction } from "@/services/market";
import { ErrorState, LoadingSkeleton } from "@/components";
import thali from "@/restaurant/assets/food/maharaja-veg-thali.webp";

type Quote = {
  offer_id: number;
  status: string;
  eligible_meals: number;
  waiting_meals: number;
  maximum_capacity: number;
  current_unit_price_paise: number | null;
  next_threshold: number | null;
  additional_eligible_meals_needed: number | null;
};
type DemoData = {
  quote: Quote;
  reference: number;
  title: string;
  tiers: [number, number][];
  participants: { id: number; quantity: number; status: string }[];
  history: Quote[];
  batch: { status: string } | null;
};

export function Demo() {
  const [scenario, set] = useState("stage");
  const action = useAction("admin");
  const query = useQuery({
    queryKey: ["admin", "demo", scenario],
    queryFn: async () =>
      (await apiClient.post<{ data: DemoData }>("/admin/demo", { scenario }))
        .data.data,
  });
  const run = (name: string, extra = {}) => {
    if (
      ["reset", "advance", "capture"].includes(name) &&
      !confirm("Confirm " + name + " for this synthetic scenario?")
    )
      return;
    action.mutate({
      url: "/admin/demo",
      body: { scenario, action: name, ...extra },
    });
  };
  const data = query.data;
  if (query.error)
    return (
      <ErrorState
        message={extractApiErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  if (!data) return <LoadingSkeleton className="h-64" />;
  const q = data.quote,
    price = q.current_unit_price_paise,
    count = q.eligible_meals;
  const active = data.participants.filter(
    (p) => !["WITHDRAWN", "EXPIRED", "CANCELLED"].includes(p.status),
  );
  const savings = price == null ? null : data.reference - price;
  const busy = action.isPending || query.isFetching;
  return (
    <div className="space-y-5">
      <section className="surface flex flex-wrap items-center gap-4">
        <img className="h-20 w-24 rounded-xl object-cover" src={thali} alt="" />
        <div className="grow">
          <small>Synthetic offer #{q.offer_id}</small>
          <h2>{data.title}</h2>Demo Kitchen A · Hostel Gate
        </div>
        <select
          aria-label="Demonstration offer"
          value={scenario}
          onChange={(e) => set(e.target.value)}
        >
          <option value="stage">Stage offer</option>
          <option value="practice">Practice offer</option>
        </select>
        <button disabled={busy} onClick={() => run("reset")}>
          Reset scenario
        </button>
      </section>
      <section className="surface space-y-5">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <small>Current unit price</small>
            <div className="text-4xl font-extrabold tracking-tight">
              {money(price)}
            </div>
          </div>
          <div>
            <small>
              {data.batch?.status.replaceAll("_", " ") || "Next price drop"}
            </small>
            <h2>
              {q.next_threshold
                ? q.additional_eligible_meals_needed +
                  (q.additional_eligible_meals_needed === 1
                    ? " more eligible meal for "
                    : " more eligible meals for ") +
                  q.next_threshold
                : price
                  ? "Lowest tier unlocked"
                  : "No active tier"}
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {data.tiers.map(([n, p]) => (
            <div
              key={n}
              className={price !== null && price <= p ? "text-emerald-700" : ""}
            >
              <b>{money(p)}</b>
              <div className="my-2 h-2 rounded bg-slate-100">
                <div
                  className="h-full rounded bg-orange-500 transition-all"
                  style={{
                    width:
                      Math.min(
                        100,
                        ((n === q.next_threshold
                          ? n - (q.additional_eligible_meals_needed ?? n)
                          : count) /
                          n) *
                          100,
                      ) + "%",
                  }}
                />
              </div>
              {n}+
            </div>
          ))}
        </div>
        <div className="metrics">
          {Object.entries({
            Students: active.length,
            "Eligible meals": count,
            "Waiting meals": q.waiting_meals,
            Capacity: q.maximum_capacity,
            "Saved per meal": money(savings),
            "Group savings": money(savings == null ? null : savings * count),
            "Batch value": money(price == null ? null : price * count),
          }).map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className="surface space-y-4">
        <h2>Participation controls</h2>
        <fieldset
          disabled={busy || q.status !== "OPEN"}
          className="flex flex-wrap gap-2"
        >
          <button onClick={() => run("regular")}>Load 43 regular</button>
          <button onClick={() => run("six")}>Add six conditional</button>
          <button className="primary" onClick={() => run("one")}>
            Add seventh · ₹80
          </button>
          <button onClick={() => run("advance")}>Advance to deadline</button>
        </fieldset>
        {data.batch?.status === "PAYMENT_PENDING" && (
          <button
            disabled={busy}
            className="primary"
            onClick={() => run("capture")}
          >
            Simulate payments
          </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run("add", {
              cap: Number(f.get("budget")) * 100,
              quantity: Number(f.get("quantity")),
            });
          }}
        >
          <fieldset
            disabled={busy || q.status !== "OPEN"}
            className="flex flex-wrap items-end gap-3"
          >
            <label>
              Max ₹ per meal
              <input
                name="budget"
                type="number"
                required
                min="1"
                max="100000"
                defaultValue="84"
              />
            </label>
            <label>
              Meals
              <input
                name="quantity"
                type="number"
                required
                min="1"
                max="60"
                defaultValue="1"
              />
            </label>
            <button>Add participant</button>
          </fieldset>
        </form>
        {active.length > 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("withdraw", {
                commitment_id: Number(new FormData(e.currentTarget).get("id")),
              });
            }}
          >
            <fieldset
              disabled={busy || q.status !== "OPEN"}
              className="flex flex-wrap gap-2"
            >
              <select name="id" aria-label="Synthetic account">
                {[...active].reverse().map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} · {p.quantity} · {p.status}
                  </option>
                ))}
              </select>
              <button>Withdraw</button>
            </fieldset>
          </form>
        )}
        <p>
          {[...new Set(data.participants.map((p) => p.status))]
            .map(
              (s) =>
                s.replaceAll("_", " ") +
                " " +
                data.participants.filter((p) => p.status === s).length,
            )
            .join(" · ")}
        </p>
      </section>
      <section className="surface">
        <h2>Pricing history</h2>
        {[...data.history].reverse().map((r, i) => (
          <div className="flex justify-between border-b py-3" key={i}>
            <span>
              {r.eligible_meals} eligible · {r.waiting_meals} waiting
            </span>
            <b>{money(r.current_unit_price_paise)}</b>
          </div>
        ))}
      </section>
    </div>
  );
}
