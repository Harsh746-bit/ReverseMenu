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
  Search,
  Sparkles,
  LogOut,
  CheckCircle2,
  Flame,
  TrendingDown,
  ShieldCheck,
  X,
} from "lucide-react";
import { profileService } from "@/services/profileService";
import { apiClient, extractApiErrorMessage } from "@/services/apiClient";
import { read, money, useRoom } from "@/services/market";
import { useAuth } from "@/hooks/useAuth";
import { getDishImage } from "@/restaurant/assets/foodImages";
import { SwitchDemoRoleButton } from "@/shared/DemoPortal";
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

const label = (s: string) => s.replaceAll("_", " ").replaceAll(".", " ").toLowerCase();

const portions = (items: Item[]) =>
  items.map((i) => i.quantity_per_meal + " " + i.unit + " " + i.item_name).join(" · ");

const blank = { item_name: "", unit: "portion", quantity_per_meal: 1 };

const QUICK_PHRASES = [
  "2 roti with dal under ₹100 at 8 pm",
  "Veg biryani under ₹120 at 1 pm",
  "Paneer thali under ₹110 at 8:30 pm",
];

function local(t: Date) {
  return new Date(+t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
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
      <Clock size={14} />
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
          max={max ? max / 100 : 9999}
          step=".01"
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
  rooms,
  go,
  refresh,
  repeat,
}: {
  budget: number;
  rooms: Room[];
  go: (view: string) => void;
  refresh: () => Promise<void>;
  repeat?: Order;
}) {
  const [phrase, setPhrase] = useState("");
  const [title, setTitle] = useState(repeat?.terms.title || "");
  const [cap, setCap] = useState(budget);
  const [items, setItems] = useState<Item[]>(
    repeat
      ? repeat.terms.items.map(([item_name, quantity_per_meal, unit]) => ({
          item_name,
          quantity_per_meal,
          unit,
        }))
      : [{ ...blank }],
  );
  const [start, setStart] = useState(local(new Date(Date.now() + 7200000)));
  const [matches, setMatches] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function parseText(textToParse: string) {
    setError("");
    try {
      const {
        data: { data: r },
      } = await apiClient.post("/demands/parse", { text: textToParse });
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
      <div className="s-pref-head">
        <span className="s-pill-tag">
          <Sparkles size={13} /> Smart Meal Request
        </span>
        <h2>What do you want to eat today?</h2>
        <p>Type naturally or configure exact portions — we’ll match nearby students automatically.</p>
      </div>

      <div className="s-nl-box">
        <input
          aria-label="Meal request"
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          placeholder="2 roti with dal under ₹100 at 8 pm"
        />
        <button
          type="button"
          className="s-main"
          disabled={!phrase.trim()}
          onClick={() => void parseText(phrase)}
        >
          Fill details
        </button>
      </div>

      <div className="s-chip-row">
        {QUICK_PHRASES.map((sample) => (
          <button
            key={sample}
            type="button"
            className="s-chip"
            onClick={() => {
              setPhrase(sample);
              void parseText(sample);
            }}
          >
            <Sparkles size={12} /> {sample}
          </button>
        ))}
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
              end: new Date(Date.parse(start) + Number(f.get("duration")) * 60000),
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
            placeholder="e.g. Dal Tadka + 3 Butter Roti"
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
                className="s-icon-btn"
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
          className="s-chip-btn"
          disabled={items.length >= 12}
          onClick={() => {
            setItems([...items, { ...blank }]);
            setMatches([]);
          }}
        >
          <Plus size={15} /> Add item
        </button>

        <div className="s-pair">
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
        </div>

        <Limits key={cap} cap={cap} quantity={repeat?.quantity} />

        <p className="s-hint">
          <ShieldCheck size={14} /> Posting signals interest privately. Your max budget is never
          shared with restaurants or other students.
        </p>

        {matches.length > 0 && (
          <div className="s-match-box">
            <h3>Similar requests nearby</h3>
            <p>Join an existing room to unlock group discounts faster, or post separately.</p>
            <div className="s-match-list">
              {rooms
                .filter((r) => matches.includes(r.id))
                .map((r) => (
                  <button
                    type="button"
                    className="s-match-item"
                    key={r.id}
                    onClick={() => go("room-" + r.id)}
                  >
                    <span>
                      <strong>{r.title}</strong>
                      <small>
                        {r.count} joined · {date(r.start)}
                      </small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                ))}
            </div>
          </div>
        )}

        {error && (
          <div className="s-alert-box" role="alert">
            {error}
          </div>
        )}

        <button className="s-main s-full" disabled={busy}>
          {matches.length ? "Create separate demand" : "Find matches & post"}
        </button>
      </form>
    </article>
  );
}

export function StudentDashboard() {
  useRoom("student");
  const { logout } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = params.get("view") || "Home";

  function go(view: string) {
    setParams({ view });
    window.scrollTo(0, 0);
  }

  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "budget" | "almost" | "joined">("all");
  const [openOfferId, setOpenOfferId] = useState<number | null>(null);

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
      setOpenOfferId(null);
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
      <main className="student s-loading-screen">
        {profile.error ? (
          <div className="s-panel">
            <h2>Could not load your campus profile</h2>
            <button className="s-main" onClick={() => void profile.refetch()}>
              Retry profile
            </button>
          </div>
        ) : (
          <div className="s-panel">
            <h2>Loading campus…</h2>
            <p>Fetching your pickup gate and live group deals.</p>
          </div>
        )}
      </main>
    );

  const { rooms = [], offers = [], saved = [], events = [] } = feed.data || {};
  const orders = history.data || [];
  const budget = p.preferred_meal_budget_paise;

  const paid = orders.filter(
    (o) =>
      o.status !== "CANCELLED" &&
      ["CAPTURED", "PARTIAL_REFUND", "REFUNDED"].includes(o.payment),
  );
  const spent = paid
    .filter(
      (o) =>
        local(new Date(o.created_at)).slice(0, 7) === local(new Date()).slice(0, 7),
    )
    .reduce((a, o) => a + o.amount_paise - o.refunded_paise, 0);
  const savings = paid.reduce(
    (a, o) => a + Math.max(0, o.quantity * o.terms.reference - o.amount_paise),
    0,
  );

  const room = rooms.find((r) => page === "room-" + r.id);
  const qLower = search.trim().toLowerCase();

  const matchesSearch = (text: string) => !qLower || text.toLowerCase().includes(qLower);

  const live = offers.filter((o) => {
    if (page === "Saved" && !saved.includes("offer-" + o.id)) return false;
    if (room && o.demand_cluster_id !== room.id) return false;
    if (!matchesSearch(`${o.title} ${o.restaurant_name} ${portions(o.items)}`)) return false;
    if (page === "Deals") {
      if (filter === "budget" && !o.fits) return false;
      if (
        filter === "almost" &&
        !(
          o.pricing.additional_eligible_meals_needed > 0 &&
          o.pricing.additional_eligible_meals_needed <= 5
        )
      )
        return false;
      if (
        filter === "joined" &&
        !reservations.data?.some(
          (v) =>
            v.offer_id === o.id &&
            ["PENDING_THRESHOLD", "ELIGIBLE", "WAITLISTED"].includes(v.status),
        )
      )
        return false;
    }
    return true;
  });

  const filteredRooms = rooms.filter((r) =>
    matchesSearch(`${r.title} ${portions(r.components)}`),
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
        <Heart size={18} fill={on ? "currentColor" : "none"} />
      </button>
    );
  }

  function demand(r: Room) {
    const offerCount = offers.filter((o) => o.demand_cluster_id === r.id).length;
    return (
      <article key={r.id} className="s-card">
        <div className="s-card-media">
          <img src={getDishImage(r.title)} alt="" />
          {save("demand", r.id)}
          <span className="s-badge-float">
            <Flame size={13} /> {r.count} student{r.count !== 1 && "s"}
          </span>
        </div>
        <div className="s-card-body">
          <div className="s-row">
            <small className="s-tag-green">
              {r.mine ? "Joined · " : ""}
              {r.quantity} meal{r.quantity !== 1 && "s"}
            </small>
            <Timer end={r.closes_at} />
          </div>
          <h3>{r.title}</h3>
          <p className="s-truncate">
            {portions(r.components) || "Custom meal"} · {date(r.start)}
          </p>
          <div className="s-card-foot">
            <span className="s-offer-pill">
              {offerCount} {offerCount === 1 ? "offer" : "offers"}
            </span>
            <button className="s-main-sm" onClick={() => go("room-" + r.id)}>
              Enter room <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </article>
    );
  }

  function deal(o: Offer) {
    const q = o.pricing;
    const price = q.current_unit_price_paise || o.tiers[0].unit_price_paise;
    const discountPct =
      o.reference_price_paise > price
        ? Math.round(((o.reference_price_paise - price) / o.reference_price_paise) * 100)
        : 0;
    const mine = rooms.find((r) => r.id === o.demand_cluster_id)?.mine;
    const c = reservations.data?.find(
      (v) =>
        v.offer_id === o.id &&
        ["PENDING_THRESHOLD", "ELIGIBLE", "WAITLISTED"].includes(v.status),
    );
    const isOpen = openOfferId === o.id;

    return (
      <article className="s-card" key={o.id}>
        <div className="s-card-media">
          <img alt="" src={getDishImage(o.title)} />
          {save("offer", o.id)}
          {discountPct > 0 && (
            <span className="s-discount-badge">
              <TrendingDown size={13} /> {discountPct}% OFF
            </span>
          )}
        </div>
        <div className="s-card-body">
          <div className="s-row">
            <small className="s-rest-name">{o.restaurant_name}</small>
            <Timer end={o.closes_at} />
          </div>
          <h3>{o.title}</h3>
          <p className="s-truncate">
            {portions(o.items)} · {date(o.delivery_start)}
          </p>
          <div className="s-price-row">
            <div>
              <strong className="s-price-now">{money(price)}</strong>{" "}
              <del>{money(o.reference_price_paise)}</del>
            </div>
            <span className={q.current_unit_price_paise ? "s-status-ok" : "s-status-wait"}>
              {q.current_unit_price_paise ? "Unlocked" : "First tier"}
            </span>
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

          <div className="s-row">
            <span className="s-sub-meta">
              {q.eligible_meals} eligible · {q.waiting_meals} waiting
            </span>
            <strong className="s-next-tier">
              {q.next_threshold
                ? (q.additional_eligible_meals_needed ?? q.next_threshold) +
                  " more for " +
                  money(q.next_unit_price_paise || price)
                : "Best tier unlocked"}
            </strong>
          </div>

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
            <div className="s-joined-box">
              <strong>
                {label(c.status)} · {c.quantity} × up to {money(c.max_unit_price_paise)}
              </strong>
              <button
                className="s-ghost-danger"
                disabled={busy}
                onClick={() => act("/commitments/" + c.id, undefined, true)}
              >
                Withdraw before close
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className={isOpen ? "s-chip-btn" : "s-main s-full"}
                onClick={() => setOpenOfferId(isOpen ? null : o.id)}
              >
                {isOpen ? (
                  <>
                    <X size={15} /> Close
                  </>
                ) : (
                  "Join offer"
                )}
              </button>

              {isOpen && (
                <form
                  className="s-form s-join-drawer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const v = limits(f);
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
                  <label className="s-check-row">
                    <input type="checkbox" name="conditional" />
                    <span>Wait for my price (conditional)</span>
                  </label>
                  <p className="s-hint">
                    Leave unchecked to join at the current tier. Each offer can become a separate
                    simulated order at close.
                  </p>
                  <button className="s-main s-full" disabled={busy}>
                    Confirm participation
                  </button>
                </form>
              )}
            </>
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
      <div className="s-wallet-left">
        <small>Monthly food budget</small>
        <h3>
          {money(spent)} <span>of {money(p.monthly_budget_paise)}</span>
        </h3>
        <div className="s-meter s-meter-dark">
          <i
            style={{
              width:
                Math.min(100, (spent / Math.max(1, p.monthly_budget_paise)) * 100) + "%",
            }}
          />
        </div>
      </div>
      <div className="s-wallet-right">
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
              <Icon size={18} />
              <span>{s}</span>
            </button>
          ))}
        </nav>

        <div className="s-head-actions">
          <SwitchDemoRoleButton />
          <button
            className="s-icon-pill"
            aria-label="Notifications"
            onClick={() => go("Notifications")}
          >
            <Bell size={19} />
            {events.length > 0 && <span className="s-dot-count">{events.length}</span>}
          </button>
          <button
            className="s-icon-pill"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => void logout()}
          >
            <LogOut size={18} />
            <span className="s-hide-sm">Sign out</span>
          </button>
        </div>
      </header>

      <div className="s-body">
        <div className="s-location-bar">
          <small>
            <MapPin size={15} />
            {p.campus_name} · {p.preferred_collection_point_name} · {p.dietary_preference}
          </small>
          <button className="s-main-sm" onClick={() => go("Create")}>
            <Plus size={15} /> New request
          </button>
        </div>

        {message && <aside role="status">{message}</aside>}

        {(feed.error || reservations.error || history.error) && (
          <button className="s-alert-box" onClick={() => void refresh()}>
            Could not refresh campus activity. Tap to retry
          </button>
        )}

        {page === "Home" && (
          <>
            <section className="s-hero">
              <img alt="" src={getDishImage("Paneer Thali")} />
              <div>
                <span className="s-pill-tag">
                  <Sparkles size={13} /> Welcome back, {p.full_name.split(" ")[0]}
                </span>
                <h1>What do you want to eat today?</h1>
                <p>
                  Pool orders with classmates at {p.preferred_collection_point_name} and unlock
                  wholesale kitchen tiers together.
                </p>
                <div className="s-hero-cta">
                  <button className="s-main" onClick={() => go("Create")}>
                    Start a meal request <ArrowRight size={18} />
                  </button>
                  <button className="s-chip-btn" onClick={() => go("Deals")}>
                    Browse live deals
                  </button>
                </div>
              </div>
            </section>

            {tracker}

            <div className="s-search-wrap">
              <Search size={18} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search thali, biryani, poha, or restaurant…"
              />
              {search && (
                <button type="button" className="s-icon-btn" onClick={() => setSearch("")}>
                  ×
                </button>
              )}
            </div>

            {almost.length > 0 && (
              <>
                <div className="s-sec-head">
                  <h2>Almost unlocked</h2>
                  <span>5 or fewer meals away from the next price drop</span>
                </div>
                <section className="s-grid">{almost.map(deal)}</section>
              </>
            )}

            <div className="s-sec-head">
              <h2>Trending on campus</h2>
              <button className="s-link-btn" onClick={() => go("Create")}>
                + Post your own
              </button>
            </div>

            {filteredRooms.length ? (
              <section className="s-grid">{filteredRooms.map(demand)}</section>
            ) : (
              <section className="s-empty-card">
                <h3>Start the first group at {p.preferred_collection_point_name}</h3>
                <p>Post what you’re craving and invite hostel friends to drop the price.</p>
                <button className="s-main" onClick={() => go("Create")}>
                  Request a meal
                </button>
              </section>
            )}

            <div className="s-sec-head">
              <h2>Picked for you</h2>
              <span>Ranked by budget, requests & restaurant score (ratings simulated)</span>
            </div>
            {offers.filter((o) => o.fits && !almost.includes(o) && matchesSearch(o.title))
              .length > 0 ? (
              <section className="s-grid">
                {offers
                  .filter((o) => o.fits && !almost.includes(o) && matchesSearch(o.title))
                  .slice(0, 3)
                  .map(deal)}
              </section>
            ) : (
              <section className="s-empty-card">
                <p>No matching offers for your current filter yet. Browse all deals or post a request.</p>
              </section>
            )}

            <button className="s-chip-btn s-center-btn" onClick={() => go("Deals")}>
              Browse all deals <ArrowRight size={16} />
            </button>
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
                <span className="s-pill-tag">
                  Live demand room · <Timer end={room.closes_at} />
                </span>
                <h1>{room.title}</h1>
                <p>{portions(room.components)}</p>
                <h3>
                  {room.count} student{room.count !== 1 && "s"} · {room.quantity} meal
                  {room.quantity !== 1 && "s"}
                </h3>
                <p>
                  {date(room.start)} – {date(room.end)}
                </p>
                <div className="s-hero-cta">
                  <button
                    className="s-chip-btn"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(invite);
                        setMessage("Invitation copied");
                      } catch {
                        setMessage(invite);
                      }
                    }}
                  >
                    <Share2 size={15} /> Copy link
                  </button>
                  <a
                    className="s-wa-btn"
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
                <div className="s-joined-box">
                  <div>
                    <strong>
                      Your request · {room.mine.quantity} × up to {money(room.mine.cap)}
                    </strong>
                    <p>Interest only. Withdraw any restaurant offer separately.</p>
                  </div>
                  <button
                    className="s-ghost-danger"
                    disabled={busy}
                    onClick={() => act("/demands/" + room.id, undefined, true)}
                  >
                    Leave demand
                  </button>
                </div>
              ) : (
                <form
                  className="s-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(
                      "/demands/" + room.id + "/join",
                      limits(new FormData(e.currentTarget)),
                    );
                  }}
                >
                  <Limits cap={budget} />
                  <button disabled={busy} className="s-main s-full">
                    Join demand
                  </button>
                </form>
              )}
            </section>
          </>
        )}

        {!room && page.startsWith("room-") && feed.data && (
          <section className="s-empty-card">
            <h3>Room closed or unavailable</h3>
            <p>Check your campus, pickup point, and dietary preferences.</p>
            <button className="s-main" onClick={() => go("Home")}>
              Back to Home
            </button>
          </section>
        )}

        {(room || page === "Deals" || page === "Saved") && (
          <>
            <div className="s-sec-head">
              <h2>
                {room
                  ? "Compare restaurant offers"
                  : page === "Saved"
                    ? "Saved offers"
                    : "Live campus deals"}
              </h2>
            </div>

            {page === "Deals" && (
              <div className="s-deals-toolbar">
                <div className="s-search-wrap">
                  <Search size={18} />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter deals by dish or restaurant…"
                  />
                </div>
                <div className="s-chip-row">
                  {(
                    [
                      ["all", "All deals"],
                      ["budget", "Fits my budget"],
                      ["almost", "Almost unlocked"],
                      ["joined", "Joined"],
                    ] as const
                  ).map(([key, text]) => (
                    <button
                      key={key}
                      type="button"
                      className={filter === key ? "s-chip active" : "s-chip"}
                      onClick={() => setFilter(key)}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {live.length ? (
              <section className="s-grid">{live.map(deal)}</section>
            ) : (
              <section className="s-empty-card">
                <p>No active offers match right now.</p>
                <button className="s-main" onClick={() => go("Create")}>
                  Create a meal request
                </button>
              </section>
            )}

            {page === "Saved" && (
              <>
                <h2>Saved requests</h2>
                {rooms.filter((r) => saved.includes("demand-" + r.id)).length ? (
                  <section className="s-grid">
                    {rooms.filter((r) => saved.includes("demand-" + r.id)).map(demand)}
                  </section>
                ) : (
                  <section className="s-empty-card">
                    <p>Tap the heart icon on any request or offer to save it here.</p>
                  </section>
                )}
              </>
            )}
          </>
        )}

        {page === "Notifications" && (
          <>
            <h2>Notifications</h2>
            {!events.length && (
              <section className="s-empty-card">
                <p>Your price drops, batch locks, and pickup updates will appear here.</p>
              </section>
            )}
            {events.map((e, i) => (
              <section className="s-panel s-notif-item" key={i}>
                <strong>{label(e.name)}</strong>
                <span>
                  Offer #{e.offer} · {date(e.time)}
                </span>
              </section>
            ))}
          </>
        )}

        {page === "Orders" && (
          <>
            <h2>Orders & collection</h2>
            {tracker}

            {active.map((c) => (
              <section className="s-panel s-joined-box" key={c.id}>
                <div>
                  <strong>
                    Offer #{c.offer_id} · {label(c.status)} · {c.quantity} × up to{" "}
                    {money(c.max_unit_price_paise)}
                  </strong>
                  <p>Active commitment before offer closes</p>
                </div>
                <button
                  className="s-ghost-danger"
                  disabled={busy}
                  onClick={() => act("/commitments/" + c.id, undefined, true)}
                >
                  Withdraw before close
                </button>
              </section>
            ))}

            {!orders.length && (
              <section className="s-empty-card">
                <p>Eligible orders appear here when an offer closes and locks.</p>
                <button className="s-main" onClick={() => go("Deals")}>
                  Explore live deals
                </button>
              </section>
            )}

            {orders.map((o) => {
              const stepPaid = ["CAPTURED", "PARTIAL_REFUND"].includes(o.payment);
              const stepKitchen = ["PREPARING", "READY", "DISPATCHED", "COMPLETED"].includes(
                o.kitchen,
              );
              const stepDelivered =
                o.status === "DELIVERED" || o.trips.every((t) => !!t.collected);
              return (
                <article className="s-panel s-order-card" key={o.id}>
                  <div className="s-row">
                    <small>
                      Order #{o.id} · {date(o.created_at)}
                    </small>
                    <span className="s-status-ok">{label(o.status)}</span>
                  </div>
                  <h3>
                    {o.quantity} × {o.terms.title} · {money(o.amount_paise)}
                  </h3>
                  <p>
                    {o.terms.destination} · {date(o.terms.start)}
                  </p>

                  <div className="s-stepper">
                    <span className="done">
                      <CheckCircle2 size={14} /> Locked
                    </span>
                    <span className={stepPaid ? "done" : ""}>
                      <CheckCircle2 size={14} /> Paid
                    </span>
                    <span className={stepKitchen ? "done" : ""}>
                      <CheckCircle2 size={14} /> Kitchen
                    </span>
                    <span className={stepDelivered ? "done" : ""}>
                      <CheckCircle2 size={14} /> Collected
                    </span>
                  </div>

                  <p className="s-sub-meta">
                    Payment: {label(o.payment)} · Kitchen: {label(o.kitchen)} · Refunded{" "}
                    {money(o.refunded_paise)}
                  </p>

                  {["AUTHORIZED", "FAILED"].includes(o.payment) && (
                    <div className="s-hero-cta">
                      {["capture", "fail"].map((action) => (
                        <button
                          key={action}
                          disabled={busy}
                          className={action === "capture" ? "s-main" : "s-ghost-danger"}
                          onClick={() =>
                            act("/orders/" + o.id + "/simulate", {
                              action,
                              key: crypto.randomUUID(),
                            })
                          }
                        >
                          {action === "capture" ? "Simulate checkout" : "Simulate failure"}
                        </button>
                      ))}
                    </div>
                  )}

                  {o.trips.map((t) => (
                    <div className="s-parcel-box" key={t.parcel_id}>
                      <strong>
                        Parcel #{t.parcel_id} · {t.quantity} meals ·{" "}
                        {t.collected ? "Collected" : label(t.status)}
                      </strong>
                      {t.simulation_code && (
                        <div className="s-code-card">
                          <span>Pickup code</span>
                          <h2>{t.simulation_code}</h2>
                          <small>
                            Share with rider only at handover · Expires <Timer end={t.expires} />
                          </small>
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="s-order-foot">
                    <details>
                      <summary>Order history</summary>
                      <p>{o.history.map(label).join(" → ")}</p>
                    </details>
                    <button className="s-chip-btn" onClick={() => go("again-" + o.id)}>
                      Reorder
                    </button>
                  </div>
                </article>
              );
            })}
          </>
        )}
      </div>
    </main>
  );
}
