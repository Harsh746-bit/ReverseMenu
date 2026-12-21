import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  Heart,
  House,
  Utensils,
  Bell,
  UserRound,
  ShoppingBag,
  MapPin,
  Plus,
  ArrowRight,
  Clock,
  Share2,
} from "lucide-react";
import { profileService } from "@/services/profileService";
import { apiClient, extractApiErrorMessage } from "@/services/apiClient";
import { read, money, useRoom } from "@/services/market";
import { getDishImage } from "@/restaurant/assets/foodImages";
import { Preferences } from "./Preferences";
import type { OfferItemInput as Item } from "@/restaurant/types";
import "./student.css";
type Room = {
  id: number;
  title: string;
  components: Item[];
  start: string;
  end: string;
  closes_at: string;
  count: number;
  quantity: number;
  mine?: { quantity: number; cap: number };
};
type Offer = {
  id: number;
  title: string;
  restaurant_name: string;
  demand_cluster_id: number;
  version: number;
  reference_price_paise: number;
  maximum_capacity: number;
  closes_at: string;
  delivery_start: string;
  items: Item[];
  tiers: { minimum_quantity: number; unit_price_paise: number }[];
  pricing: {
    eligible_meals: number;
    waiting_meals: number;
    current_unit_price_paise: number;
    next_threshold: number;
    next_unit_price_paise: number;
    additional_eligible_meals_needed: number;
  };
  fits: boolean;
  requested: boolean;
};
type Market = {
  rooms: Room[];
  offers: Offer[];
  saved: string[];
  events: { name: string; time: string; offer: number }[];
};
type Commitment = {
  id: number;
  offer_id: number;
  quantity: number;
  status: string;
  max_unit_price_paise: number;
};
type Order = {
  id: number;
  status: string;
  quantity: number;
  created_at: string;
  amount_paise: number;
  refunded_paise: number;
  kitchen: string;
  history: string[];
  payment: string;
  terms: {
    destination: string;
    title: string;
    reference: number;
    items: [string, number, string][];
    start: string;
  };
  trips: {
    quantity: number;
    status: string;
    parcel_id: number;
    collected: string;
    simulation_code?: string;
    expires: string;
  }[];
};
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const label = (s: string) =>
  s.replaceAll("_", " ").replaceAll(".", " ").toLowerCase();
const portions = (items: Item[]) =>
  items
    .map((i) => i.quantity_per_meal + " " + i.unit + " " + i.item_name)
    .join(" · ");
const blank = { item_name: "", unit: "portion", quantity_per_meal: 1 };
function local(t: Date) {
  return new Date(+t - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function Timer({ end }: { end: string }) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const n = Math.max(0, Math.ceil((Date.parse(end) - now) / 1000));
  return (
    <span className="s-clock">
      <Clock size={15} />
      {n
        ? [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
            .map((x) => String(x).padStart(2, "0"))
            .join(":")
        : "Closed"}
    </span>
  );
}
function Limits({
  cap,
  quantity = 1,
  max,
}: {
  cap: number;
  quantity?: number;
  max?: number;
}) {
  return (
    <div className="s-pair">
      <label>
        Meals
        <input
          name="quantity"
          required
          defaultValue={quantity}
          type="number"
          min={1}
          max={50}
        />
      </label>
      <label>
        Private max ₹ / meal
        <input
          required
          name="cap"
          defaultValue={cap / 100}
          type="number"
          min={1}
          step=".01"
          max={max ? max / 100 : undefined}
        />
      </label>
    </div>
  );
}
function limits(f: FormData) {
  return {
    quantity: Number(f.get("quantity")),
    cap: Math.round(Number(f.get("cap")) * 100),
  };
}
function Composer({
  budget,
  repeat,
  rooms,
  go,
  refresh,
}: {
  budget: number;
  repeat?: Order;
  rooms: Room[];
  go: (s: string) => void;
  refresh: () => Promise<void>;
}) {
  const [phrase, setPhrase] = useState(""),
    [title, setTitle] = useState(repeat?.terms.title || ""),
    [items, setItems] = useState<Item[]>(
      repeat?.terms.items.map(([item_name, quantity_per_meal, unit]) => ({
        item_name,
        quantity_per_meal,
        unit,
      })) || [{ ...blank }],
    ),
    [start, setStart] = useState(local(new Date(Date.now() + 7200000))),
    [cap, setCap] = useState(budget),
    [matches, setMatches] = useState<number[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function parse() {
    try {
      const {
        data: { data: r },
      } = await apiClient.post("/demands/parse", { text: phrase });
      if (!r.components.length) {
        setError("Include a dish name.");
        return;
      }
      setMatches([]);
      setTitle(r.title);
      setItems(r.components);
      setError("");
      if (r.cap) setCap(r.cap);
      if (r.hour != null) {
        const t = new Date();
        t.setHours(r.hour, r.minute);
        if (+t < Date.now()) t.setDate(t.getDate() + 1);
        setStart(local(t));
      }
    } catch (e) {
      setError(extractApiErrorMessage(e));
    }
  }
  return (
    <article className="s-panel">
      <h2>What do you want to eat today?</h2>
      <div className="s-row">
        <input
          aria-label="Meal request"
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          placeholder="2 roti with dal under ₹100 at 8 pm"
        />
        <button disabled={!phrase.trim()} onClick={parse}>
          Fill details
        </button>
      </div>
      <form
        className="s-form"
        onChange={() => setMatches([])}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          try {
            const {
              data: { data: r },
            } = await apiClient.post("/demands", {
              ...limits(f),
              title,
              components: items,
              start: new Date(start),
              end: new Date(
                Date.parse(start) + Number(f.get("duration")) * 60000,
              ),
              separate: !!matches.length,
            });
            await refresh();
            if (r.id) go("room-" + r.id);
            else setMatches(r.matches);
          } catch (err) {
            setError(extractApiErrorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Meal name
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={2}
          />
        </label>
        <strong>In each meal</strong>
        {items.map((i, n) => {
          function edit(p: Partial<Item>) {
            setItems(items.map((v, k) => (k === n ? { ...v, ...p } : v)));
          }
          return (
            <div className="s-items" key={n}>
              <input
                aria-label="Food item"
                placeholder="Dal"
                required
                value={i.item_name}
                onChange={(e) => edit({ item_name: e.target.value })}
              />
              <input
                aria-label="Portions"
                type="number"
                required
                min={1}
                max={50}
                value={i.quantity_per_meal || ""}
                onChange={(e) => edit({ quantity_per_meal: +e.target.value })}
              />
              <input
                aria-label="Unit"
                required
                value={i.unit}
                onChange={(e) => edit({ unit: e.target.value })}
              />
              <button
                type="button"
                aria-label="Remove item"
                disabled={items.length === 1}
                onClick={() => {
                  setItems(items.filter((_, k) => k !== n));
                  setMatches([]);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
        <button
          type="button"
          disabled={items.length >= 12}
          onClick={() => {
            setItems([...items, { ...blank }]);
            setMatches([]);
          }}
        >
          + Add item
        </button>
        <label>
          Pickup from
          <input
            type="datetime-local"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          Pickup window (minutes)
          <input
            name="duration"
            required
            type="number"
            min={5}
            max={240}
            defaultValue={60}
          />
        </label>
        <Limits key={cap} cap={cap} quantity={repeat?.quantity} />
        <p>
          Posting signals interest. Choose a restaurant offer separately to
          authorize an order.
        </p>
        {matches.length > 0 && (
          <>
            <h3>Similar requests nearby</h3>
            {rooms
              .filter((r) => matches.includes(r.id))
              .map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => go("room-" + r.id)}
                >
                  View {r.title} · {r.count} joined · {date(r.start)}
                </button>
              ))}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="s-main" disabled={busy}>
          {matches.length ? "Create separate demand" : "Find matches & post"}
        </button>
      </form>
    </article>
  );
}
export function StudentDashboard() {
  useRoom("student");
  const [params, setParams] = useSearchParams(),
    page = params.get("view") || "Home";
  function go(view: string) {
    setParams({ view });
    window.scrollTo(0, 0);
  }
  const qc = useQueryClient(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const profile = useQuery({
    queryKey: ["student", "profile"],
    queryFn: () => profileService.getStudentProfile(),
  });
  const options = { refetchInterval: 4000, enabled: !!profile.data };
  const feed = useQuery({
    ...options,
    queryKey: ["student", "feed"],
    queryFn: () => read<Market>("/demands"),
  });
  const reservations = useQuery({
    ...options,
    queryKey: ["student", "reservations"],
    queryFn: () => read<Commitment[]>("/commitments/me"),
  });
  const history = useQuery({
    ...options,
    queryKey: ["student", "history"],
    queryFn: () => read<Order[]>("/orders"),
  });
  useEffect(() => {
    const invite = sessionStorage.getItem("mealInvite");
    if (invite && /^room-\d+$/.test(invite)) {
      sessionStorage.removeItem("mealInvite");
      setParams({ view: invite }, { replace: true });
    }
  }, [setParams]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => setMessage(""), 4800);
      return () => clearTimeout(t);
    }
  }, [message]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["student"] });
  async function act(url: string, body?: unknown, remove = false) {
    setBusy(true);
    try {
      if (remove) await apiClient.delete(url);
      else
        await apiClient.post(url, body, {
          headers: { "Idempotency-Key": crypto.randomUUID() },
        });
      await refresh();
      setMessage("Updated successfully");
    } catch (e) {
      setMessage(extractApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const p = profile.data;
  if (!p)
    return (
      <main className="student">
        {profile.error ? (
          <button onClick={() => void profile.refetch()}>Retry profile</button>
        ) : (
          "Loading campus…"
        )}
      </main>
    );
  const { rooms = [], offers = [], saved = [], events = [] } = feed.data || {};
  const orders = history.data || [],
    budget = p.preferred_meal_budget_paise;
  const paid = orders.filter(
    (o) =>
      o.status !== "CANCELLED" &&
      ["CAPTURED", "PARTIAL_REFUND", "REFUNDED"].includes(o.payment),
  );
  const spent = paid
    .filter(
      (o) =>
        local(new Date(o.created_at)).slice(0, 7) ===
        local(new Date()).slice(0, 7),
    )
    .reduce((a, o) => a + o.amount_paise - o.refunded_paise, 0);
  const savings = paid.reduce(
    (a, o) => a + Math.max(0, o.quantity * o.terms.reference - o.amount_paise),
    0,
  );
  const room = rooms.find((r) => page === "room-" + r.id);
  const live = offers.filter((o) =>
    page === "Saved"
      ? saved.includes("offer-" + o.id)
      : room
        ? o.demand_cluster_id === room.id
        : true,
  );
  const almost = offers.filter(
    (o) =>
      o.pricing.additional_eligible_meals_needed > 0 &&
      o.pricing.additional_eligible_meals_needed <= 5,
  );
  function save(kind: string, id: number) {
    const on = saved.includes(kind + "-" + id);
    return (
      <button
        className="s-save"
        aria-label={(on ? "Unsave " : "Save ") + kind}
        aria-pressed={on}
        disabled={busy}
        onClick={() => act("/demands/save/" + kind + "/" + id)}
      >
        <Heart size={19} fill={on ? "currentColor" : "none"} />
      </button>
    );
  }
  function demand(r: Room) {
    return (
      <article key={r.id} className="s-card">
        <img src={getDishImage(r.title)} alt="" />
        {save("demand", r.id)}
        <div>
          <small>
            {r.mine ? "Joined · " : ""}
            {r.count} student{r.count !== 1 && "s"} · {r.quantity} meal
            {r.quantity !== 1 && "s"}
          </small>
          <h3>{r.title}</h3>
          <p>
            {date(r.start)} ·{" "}
            {offers.filter((o) => o.demand_cluster_id === r.id).length} offers
          </p>
          <button className="s-row" onClick={() => go("room-" + r.id)}>
            Enter room <ArrowRight size={16} />
          </button>
        </div>
      </article>
    );
  }
  function deal(o: Offer) {
    const q = o.pricing,
      price = q.current_unit_price_paise || o.tiers[0].unit_price_paise;
    const mine = rooms.find((r) => r.id === o.demand_cluster_id)?.mine;
    const c = reservations.data?.find(
      (v) =>
        v.offer_id === o.id &&
        ["PENDING_THRESHOLD", "ELIGIBLE", "WAITLISTED"].includes(v.status),
    );
    return (
      <article className="s-card" key={o.id}>
        <img alt="" src={getDishImage(o.title)} />
        {save("offer", o.id)}
        <div>
          <div className="s-row">
            <small>{o.restaurant_name}</small>
            <Timer end={o.closes_at} />
          </div>
          <h3>{o.title}</h3>
          <p>
            {portions(o.items)} · {date(o.delivery_start)}
          </p>
          <div className="s-row">
            <h2>
              {money(price)} <del>{money(o.reference_price_paise)}</del>
            </h2>
            <small>
              {q.current_unit_price_paise ? "Unlocked" : "First tier"}
            </small>
          </div>
          <div className="s-meter">
            <i
              style={{
                width:
                  Math.min(
                    100,
                    (100 * q.eligible_meals) /
                      (q.next_threshold || q.eligible_meals || 1),
                  ) + "%",
              }}
            />
          </div>
          <p>
            {q.eligible_meals} eligible · {q.waiting_meals} waiting
          </p>
          <strong>
            {q.next_threshold
              ? (q.additional_eligible_meals_needed ?? q.next_threshold) +
                " more for " +
                money(q.next_unit_price_paise || price)
              : "Best tier unlocked"}
          </strong>
          <div className="s-ladder">
            {o.tiers.map((t) => (
              <span
                key={t.minimum_quantity}
                className={q.eligible_meals >= t.minimum_quantity ? "won" : ""}
              >
                {t.minimum_quantity}+<b>{money(t.unit_price_paise)}</b>
              </span>
            ))}
          </div>
          {c ? (
            <>
              <strong>
                {label(c.status)} · {c.quantity} × up to{" "}
                {money(c.max_unit_price_paise)}
              </strong>
              <button
                disabled={busy}
                onClick={() => act("/commitments/" + c.id, undefined, true)}
              >
                Withdraw before close
              </button>
            </>
          ) : (
            <details>
              <summary>Join offer</summary>
              <form
                className="s-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    v = limits(f);
                  void act("/commitments", {
                    offer_id: o.id,
                    offer_version: o.version,
                    quantity: v.quantity,
                    max_unit_price_paise: v.cap,
                    allow_conditional: f.has("conditional"),
                    required_items: o.items.map((i) => i.item_name),
                  });
                }}
              >
                <Limits
                  cap={mine?.cap || budget}
                  quantity={mine?.quantity}
                  max={mine?.cap}
                />
                <label>
                  <input type="checkbox" name="conditional" /> Wait for my price
                  (conditional)
                </label>
                <p>
                  Leave unchecked to join at the current tier. Each offer can
                  become a separate simulated order at close.
                </p>
                <button className="s-main" disabled={busy}>
                  Confirm participation
                </button>
              </form>
            </details>
          )}
        </div>
      </article>
    );
  }
  const invite = location.origin + "/student?view=" + page;
  const tabs = [
    ["Home", House],
    ["Deals", Utensils],
    ["Saved", Heart],
    ["Orders", ShoppingBag],
    ["Profile", UserRound],
  ] as const;
  const active =
    reservations.data?.filter((c) =>
      ["PENDING_THRESHOLD", "ELIGIBLE", "WAITLISTED"].includes(c.status),
    ) || [];
  const tracker = (
    <section className="s-wallet">
      <div>
        <small>This month</small>
        <h3>
          {money(spent)} of {money(p.monthly_budget_paise)}
        </h3>
        <div className="s-meter">
          <i
            style={{
              width:
                Math.min(
                  100,
                  (spent / Math.max(1, p.monthly_budget_paise)) * 100,
                ) + "%",
            }}
          />
        </div>
      </div>
      <div>
        <small>All-time savings</small>
        <h3>{money(savings)}</h3>
      </div>
    </section>
  );
  return (
    <main className="student">
      <header>
        <button onClick={() => go("Home")} className="s-logo">
          Reverse<span>Menu</span>
        </button>
        <nav>
          {tabs.map(([s, Icon]) => (
            <button
              key={s}
              aria-current={page === s ? "page" : undefined}
              onClick={() => go(s)}
            >
              <Icon size={20} />
              {s}
            </button>
          ))}
        </nav>
        <button aria-label="Notifications" onClick={() => go("Notifications")}>
          <Bell size={21} />
        </button>
      </header>
      <div className="s-body">
        <div className="s-row">
          <small>
            <MapPin size={15} />
            {p.campus_name} · {p.preferred_collection_point_name} ·{" "}
            {p.dietary_preference}
          </small>
          <button onClick={() => go("Create")}>
            <Plus size={16} /> New request
          </button>
        </div>
        {message && <aside role="status">{message}</aside>}
        {(feed.error || reservations.error || history.error) && (
          <button onClick={() => void refresh()}>
            Could not refresh campus activity. Retry
          </button>
        )}
        {page === "Home" && (
          <>
            <section className="s-hero">
              <img alt="" src={getDishImage("Paneer Thali")} />
              <div>
                <strong>Welcome back, {p.full_name.split(" ")[0]}</strong>
                <h1>What do you want to eat today?</h1>
                <p>Join classmates and unlock lower prices together.</p>
                <button className="s-main" onClick={() => go("Create")}>
                  Start a meal request <ArrowRight size={19} />
                </button>
              </div>
            </section>
            {tracker}
            {almost.length > 0 && (
              <>
                <h2>Almost unlocked</h2>
                <section className="s-grid">{almost.map(deal)}</section>
              </>
            )}
            <h2>Trending on campus</h2>
            {rooms.length ? (
              <section className="s-grid">{rooms.map(demand)}</section>
            ) : (
              <section className="s-panel">
                <h3>Start the first group at your pickup point</h3>
                <button onClick={() => go("Create")}>Request a meal</button>
              </section>
            )}
            <h2>Picked for you</h2>
            <p>
              Ranked by budget, requests and restaurant score. Ratings are
              simulated.
            </p>
            <section className="s-grid">
              {offers
                .filter((o) => o.fits && !almost.includes(o))
                .slice(0, 3)
                .map(deal)}
            </section>
            <button onClick={() => go("Deals")}>Browse all deals →</button>
          </>
        )}
        {page === "Profile" && (
          <>
            {tracker}
            <Preferences p={p} />
          </>
        )}
        {(page === "Create" || page.startsWith("again-")) && (
          <Composer
            budget={budget}
            rooms={rooms}
            go={go}
            refresh={refresh}
            repeat={orders.find((o) => "again-" + o.id === page)}
          />
        )}
        {room && (
          <>
            <section className="s-hero">
              <img alt="" src={getDishImage(room.title)} />
              <div>
                <strong>
                  Live demand room · <Timer end={room.closes_at} />
                </strong>
                <h1>{room.title}</h1>
                <p>{portions(room.components)}</p>
                <h3>
                  {room.count} student{room.count !== 1 && "s"} ·{" "}
                  {room.quantity} meal{room.quantity !== 1 && "s"}
                </h3>
                <p>
                  {date(room.start)} – {date(room.end)}
                </p>
                <div className="s-row">
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(invite);
                        setMessage("Invitation copied");
                      } catch {
                        setMessage(invite);
                      }
                    }}
                  >
                    <Share2 size={16} /> Copy link
                  </button>
                  <a
                    href={
                      "https://wa.me/?text=" +
                      encodeURIComponent("Join my campus meal • " + invite)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp ↗
                  </a>
                </div>
              </div>
            </section>
            <section className="s-panel">
              {room.mine ? (
                <>
                  <strong>
                    Your request · {room.mine.quantity} × up to{" "}
                    {money(room.mine.cap)}
                  </strong>
                  <p>Interest only. Withdraw any offer separately.</p>
                  <button
                    disabled={busy}
                    onClick={() => act("/demands/" + room.id, undefined, true)}
                  >
                    Leave demand
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(
                      "/demands/" + room.id + "/join",
                      limits(new FormData(e.currentTarget)),
                    );
                  }}
                >
                  <Limits cap={budget} />
                  <button disabled={busy} className="s-main">
                    Join demand
                  </button>
                </form>
              )}
            </section>
          </>
        )}
        {!room && page.startsWith("room-") && feed.data && (
          <p>
            Room closed or unavailable. Check your campus, pickup point and
            diet.
          </p>
        )}
        {(room || page === "Deals" || page === "Saved") && (
          <>
            <h2>
              {room
                ? "Compare restaurant offers"
                : page === "Saved"
                  ? "Saved offers"
                  : "Live campus deals"}
            </h2>
            {live.length ? (
              <section className="s-grid">{live.map(deal)}</section>
            ) : (
              <p>No active offers here yet.</p>
            )}
            {page === "Saved" && (
              <>
                <h2>Saved requests</h2>
                <section className="s-grid">
                  {rooms
                    .filter((r) => saved.includes("demand-" + r.id))
                    .map(demand)}
                </section>
              </>
            )}
          </>
        )}
        {page === "Notifications" && (
          <>
            <h2>Notifications</h2>
            {!events.length && (
              <p>Your price and pickup updates will appear here.</p>
            )}
            {events.map((e, i) => (
              <section className="s-panel" key={i}>
                <strong>{label(e.name)}</strong> · Offer #{e.offer} ·{" "}
                {date(e.time)}
              </section>
            ))}
          </>
        )}
        {page === "Orders" && (
          <>
            <h2>Orders & collection</h2>
            {tracker}
            {active.map((c) => (
              <section className="s-panel" key={c.id}>
                <strong>
                  Offer #{c.offer_id} · {label(c.status)} · {c.quantity} × up to{" "}
                  {money(c.max_unit_price_paise)}
                </strong>
                <button
                  disabled={busy}
                  onClick={() => act("/commitments/" + c.id, undefined, true)}
                >
                  Withdraw before close
                </button>
              </section>
            ))}
            {!orders.length && <p>Eligible orders appear when offers close.</p>}
            {orders.map((o) => (
              <article className="s-panel" key={o.id}>
                <small>
                  #{o.id} · {date(o.created_at)}
                </small>
                <h3>
                  {o.quantity} × {o.terms.title} · {money(o.amount_paise)}
                </h3>
                <p>
                  {o.terms.destination} · {date(o.terms.start)}
                </p>
                <strong>
                  {label(o.status)} · Kitchen {label(o.kitchen)}
                </strong>
                <p>
                  Simulated payment · {label(o.payment)} · Refunded{" "}
                  {money(o.refunded_paise)}
                </p>
                {["AUTHORIZED", "FAILED"].includes(o.payment) && (
                  <div className="s-row">
                    {["capture", "fail"].map((action) => (
                      <button
                        key={action}
                        disabled={busy}
                        className={action === "capture" ? "s-main" : ""}
                        onClick={() =>
                          act("/orders/" + o.id + "/simulate", {
                            action,
                            key: crypto.randomUUID(),
                          })
                        }
                      >
                        {action === "capture"
                          ? "Simulate checkout"
                          : "Simulate failure"}
                      </button>
                    ))}
                  </div>
                )}
                {o.trips.map((t) => (
                  <div key={t.parcel_id}>
                    <strong>
                      Parcel #{t.parcel_id} · {t.quantity} meals ·{" "}
                      {t.collected ? "Collected" : label(t.status)}
                    </strong>
                    {t.simulation_code && (
                      <>
                        <h2>Pickup code {t.simulation_code}</h2>
                        <p>
                          Give this code to the rider only when collecting your
                          meal. Expires <Timer end={t.expires} />
                        </p>
                      </>
                    )}
                  </div>
                ))}
                <details>
                  <summary>Order history</summary>
                  {o.history.map(label).join(" → ")}
                </details>
                <button onClick={() => go("again-" + o.id)}>Reorder</button>
              </article>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
