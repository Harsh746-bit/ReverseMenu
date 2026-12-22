import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  ChartColumn,
  Settings,
  FlaskConical,
  Wallet,
  Utensils,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SwitchDemoRoleButton } from "@/shared/DemoPortal";
import { money, read, useAction, useRoom } from "@/services/market";
import { extractApiErrorMessage } from "@/services/apiClient";
import { profileService } from "@/services/profileService";
import { LoadingSkeleton, ErrorState } from "@/components";
import { Demo } from "./Demo";
import "./operations.css";

type Row = Record<string, string | number | boolean | null>;
type Data = {
  metrics: Record<string, number>;
  tables: Record<string, Row[]>;
  demo: boolean;
  synthetic: boolean;
};
const groups = [
  ["Overview", Activity, ["Dashboard", "Live marketplace", "Campus activity"]],
  [
    "Management",
    Building2,
    [
      "Students",
      "Restaurants",
      "Delivery partners",
      "Campuses",
      "Collection points",
    ],
  ],
  [
    "Operations",
    Utensils,
    [
      "Demand monitoring",
      "Active offers",
      "Pricing monitor",
      "Order batches",
      "Kitchen status",
      "Delivery management",
    ],
  ],
  [
    "Finance",
    Wallet,
    ["Transactions", "Refunds", "Settlements", "Financial analytics"],
  ],
  [
    "Intelligence",
    ChartColumn,
    ["Demand forecasting", "Restaurant performance"],
  ],
  [
    "System",
    Settings,
    ["MCP health", "Audit logs", "Notifications", "Settings"],
  ],
  ["Development", FlaskConical, ["Pricing demo"]],
] as const;
const label = (s: string) => s.replaceAll("_", " ").replace(" paise", "");
const display = (k: string, v: Row[string]) =>
  v == null
    ? "—"
    : k.endsWith("paise")
      ? money(Number(v))
      : k === "weekday"
        ? [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ][Number(v)]
        : typeof v === "boolean"
          ? v
            ? "Yes"
            : "No"
          : /^\d{4}-\d\d-\d\dT/.test(String(v))
            ? new Date(String(v)).toLocaleString("en-IN")
            : label(String(v));
function Records({ name, data }: { name: string; data: Data }) {
  const [term, search] = useState(""),
    [sort, order] = useState(""),
    [desc, reverse] = useState(false),
    [page, go] = useState(0),
    [selected, select] = useState<Row>();
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useAction("admin");
  const rows = data.tables[name] ?? [];
  const keys = Object.keys(rows[0] ?? {});
  const filtered = rows
    .filter((r) =>
      Object.values(r).join(" ").toLowerCase().includes(term.toLowerCase()),
    )
    .sort((a, b) =>
      sort
        ? String(a[sort]).localeCompare(String(b[sort]), undefined, {
            numeric: true,
          }) * (desc ? -1 : 1)
        : 0,
    );
  const mutate = (url: string, body?: unknown) => {
    if (confirm("Apply this change to the selected record?"))
      action.mutate({ url, body });
  };
  function actions(r: Row) {
    if (name === "Restaurants" && data.demo && r.is_demo)
      return (
        <button
          onClick={() =>
            mutate(
              "/admin/restaurants/" +
                r.id +
                "?approved=" +
                (r.verification_status !== "VERIFIED"),
            )
          }
        >
          {r.verification_status === "VERIFIED" ? "Suspend" : "Approve"}
        </button>
      );
    if (name === "Order batches") {
      if (r.status === "DELIVERED")
        return (
          <button onClick={() => mutate("/batches/" + r.id + "/settle")}>
            Settle
          </button>
        );
      if (
        r.status === "READY_FOR_PICKUP" &&
        !data.tables["Delivery management"].some((t) => t.batch_id === r.id)
      )
        return data.tables["Delivery partners"]
          .filter(
            (t) =>
              t.is_demo === r.demo && t.availability_status === "AVAILABLE",
          )
          .map((t) => (
            <button
              key={String(t.user_id)}
              onClick={() =>
                mutate(
                  "/deliveries/plan/" + r.id + "?rider_user_id=" + t.user_id,
                )
              }
            >
              Assign rider #{t.user_id}
            </button>
          ));
    }
    if (name === "Transactions") {
      const path = "/orders/" + r.order + "/simulate";
      if (["AUTHORIZED", "FAILED"].includes(String(r.status)))
        return (
          <>
            <button
              onClick={() =>
                mutate(path, { action: "capture", key: crypto.randomUUID() })
              }
            >
              Simulate capture
            </button>
            {r.status === "FAILED" && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Cancel the entire batch and refund captured payments?",
                    )
                  )
                    mutate(path, {
                      action: "release",
                      key: crypto.randomUUID(),
                    });
                }}
              >
                Cancel and refund batch
              </button>
            )}
          </>
        );
      if (
        data.tables["Order batches"].some(
          (b) => b.id === r.batch && b.status === "DELIVERED",
        ) &&
        r.status !== "REFUNDED"
      )
        return (
          <button
            onClick={() => {
              const amount = prompt("Refund amount in paise");
              if (amount)
                mutate(path, {
                  key: crypto.randomUUID(),
                  action: "refund",
                  amount_paise: Number(amount),
                });
            }}
          >
            Refund
          </button>
        );
    }
  }
  return (
    <section className="surface min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2>
          {name} · {filtered.length}
        </h2>
        <input
          type="search"
          placeholder="Search records"
          aria-label="Search records"
          value={term}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
      </div>
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-slate-500">
          {term ? "No matching records." : "No records yet."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Details</th>
                {keys.map((k) => (
                  <th key={k}>
                    <button
                      onClick={() => {
                        order(k);
                        reverse(sort === k && !desc);
                      }}
                    >
                      {label(k)} {sort === k ? (desc ? "↓" : "↑") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(page * 10, page * 10 + 10).map((r, i) => (
                <tr key={i}>
                  <td>
                    <fieldset
                      disabled={action.isPending}
                      className="flex gap-2"
                    >
                      <button
                        onClick={() => {
                          select(r);
                          dialog.current?.showModal();
                        }}
                      >
                        View
                      </button>
                      {actions(r)}
                    </fieldset>
                  </td>
                  {keys.map((k) => (
                    <td key={k}>
                      {k.includes("status") ? (
                        <span className="state">{display(k, r[k])}</span>
                      ) : (
                        display(k, r[k])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtered.length > 10 && (
        <footer className="mt-4 flex items-center justify-end gap-3">
          <button disabled={!page} onClick={() => go(page - 1)}>
            Previous
          </button>
          {page + 1}
          <button
            disabled={page * 10 + 10 >= filtered.length}
            onClick={() => go(page + 1)}
          >
            Next
          </button>
        </footer>
      )}
      <dialog
        ref={dialog}
        className="ml-auto mr-0 h-full max-h-full w-96 p-6 backdrop:bg-slate-900/40"
      >
        <button
          className="float-right"
          onClick={() => dialog.current?.close()}
          aria-label="Close details"
        >
          <X size={16} />
        </button>
        <h2>{name}</h2>
        {selected &&
          Object.entries(selected).map(([k, v]) => (
            <div className="my-4" key={k}>
              <small>{label(k)}</small>
              {display(k, v)}
            </div>
          ))}
      </dialog>
    </section>
  );
}

export function AdminDashboard() {
  const { logout } = useAuth();
  const [page, setPage] = useState("Dashboard"),
    [open, toggle] = useState(false);
  const overview = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => profileService.getAdminOverview(),
  });
  const query = useQuery({
    queryKey: ["admin", "operations"],
    queryFn: () => read<Data>("/admin/operations"),
    enabled: !!overview.data,
    refetchInterval: 30000,
  });
  useRoom("admin");
  const data = query.data;
  const go = (s: string) => {
    setPage(s);
    toggle(false);
    window.scrollTo(0, 0);
  };
  return (
    <div className="ops min-h-dvh bg-[#f6f7fb] lg:pl-60">
      <aside
        className={
          (open ? "block" : "hidden") +
          " fixed inset-y-0 left-0 z-30 w-60 overflow-y-auto bg-[#101828] p-4 text-white lg:block"
        }
      >
        <div className="mb-6 flex items-center gap-2 p-2 text-lg font-extrabold">
          <Utensils color="#fc8019" />
          ReverseMenu
          <button
            className="ml-auto lg:hidden"
            onClick={() => toggle(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>
        {groups.map(([title, Icon, links]) =>
          title === "Development" && !data?.demo ? null : (
            <nav aria-label={title} key={title}>
              <h3>
                <Icon size={14} />
                {title}
              </h3>
              {links.map((s) => (
                <button
                  key={s}
                  aria-current={s === page ? "page" : undefined}
                  onClick={() => go(s)}
                >
                  {s}
                </button>
              ))}
            </nav>
          ),
        )}
      </aside>
      <header className="flex items-center justify-between gap-2 border-b bg-white px-4 py-4 md:px-8">
        <button
          className="lg:hidden"
          aria-label="Open menu"
          onClick={() => toggle(true)}
        >
          <Menu size={18} />
        </button>
        <b>ReverseMenu / Admin</b>
        <div className="flex items-center gap-2 ml-auto">
          <SwitchDemoRoleButton />
          <button onClick={() => void logout()}>
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] space-y-5 p-4 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <small>Campus operations</small>
            <h1>{page}</h1>
          </div>
          {data?.demo && page !== "Pricing demo" && (
            <button className="primary" onClick={() => go("Pricing demo")}>
              <FlaskConical size={16} />
              Pricing demo
            </button>
          )}
        </div>
        <p className="text-slate-600">
          {data?.synthetic ? "Includes synthetic activity. " : ""}Payments,
          refunds and settlements are simulated.
        </p>
        {overview.error || query.error ? (
          <ErrorState
            title="Could not load admin overview"
            message={extractApiErrorMessage(overview.error || query.error)}
            onRetry={() => void (overview.error ? overview : query).refetch()}
          />
        ) : !data ? (
          <LoadingSkeleton className="h-80" />
        ) : page === "Pricing demo" ? (
          <Demo />
        ) : page === "Dashboard" ? (
          <>
            <section className="metrics">
              {Object.entries(data.metrics).map(([key, v]) => (
                <div key={key}>
                  <small>{key}</small>
                  <strong>
                    {[
                      "Gross order value",
                      "Refunds",
                      "Student savings",
                      "Restaurant payouts",
                    ].includes(key)
                      ? money(v)
                      : v}
                  </strong>
                </div>
              ))}
            </section>
            <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
              <section className="surface">
                <h2>Batch progress</h2>
                <p className="mb-4 text-slate-500">Meals by fulfilment stage</p>
                {[
                  "PAYMENT_PENDING",
                  "PAYMENT_CONFIRMED",
                  "PREPARING",
                  "READY_FOR_PICKUP",
                  "OUT_FOR_DELIVERY",
                  "DELIVERED",
                  "SETTLED",
                ].map((stage) => {
                  const n = data.tables["Order batches"]
                    .filter((b) => b.status === stage)
                    .reduce((v, b) => v + Number(b.quantity), 0);
                  return (
                    <div
                      key={stage}
                      className="mb-3 grid grid-cols-[9rem_1fr_2rem] items-center gap-2 text-xs"
                    >
                      <span>{label(stage).toLowerCase()}</span>
                      <div className="h-2 rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-[#FC8019]"
                          style={{
                            width:
                              (100 * n) /
                                Math.max(
                                  1,
                                  data.tables["Order batches"].reduce(
                                    (s, b) => s + Number(b.quantity),
                                    0,
                                  ),
                                ) +
                              "%",
                          }}
                        />
                      </div>
                      <b>{n}</b>
                    </div>
                  );
                })}
                <button onClick={() => go("Order batches")}>
                  Manage batches <ArrowUpRight size={14} />
                </button>
              </section>
              <section className="surface">
                <h2>Recent activity</h2>
                {data.tables["Live marketplace"].slice(0, 5).map((r) => (
                  <div
                    className="flex flex-wrap justify-between gap-2 border-b py-4"
                    key={String(r.id)}
                  >
                    <b>{String(r.event).replace(".", " ")}</b>Offer #{r.offer}
                  </div>
                ))}
                {!data.tables["Live marketplace"].length && (
                  <p className="my-6">No marketplace events yet.</p>
                )}
                <button className="mt-4" onClick={() => go("Live marketplace")}>
                  All activity <ArrowUpRight size={14} />
                </button>
              </section>
            </div>
          </>
        ) : (
          <>
            {page === "Demand forecasting" && (
              <p>
                Synthetic weekday estimates · Kitchen orders require
                confirmation.
              </p>
            )}
            <Records name={page} key={page} data={data} />
          </>
        )}
      </main>
    </div>
  );
}
