import { useState } from "react";
import { createPortal } from "react-dom";
import { useInRouterContext, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChefHat,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getRoleDashboardPath } from "@/authentication/AuthContext";

type RoleName = "STUDENT" | "RESTAURANT" | "DELIVERY" | "ADMIN";

interface DemoRoleCard {
  role: RoleName;
  title: string;
  email: string;
  password: string;
  description: string;
  highlights: string[];
  icon: typeof GraduationCap;
  accent: string;
}

const DEMO_ROLE_CARDS: DemoRoleCard[] = [
  {
    role: "STUDENT",
    title: "Student",
    email: "student@example.test",
    password: import.meta.env.VITE_DEMO_STUDENT_PASSWORD || "StudentDemo@123",
    description:
      "Post meal requests, join live price-unlock rooms, set a private max budget, and collect parcels.",
    highlights: ["Live campus deals", "Monthly savings tracker", "Private pickup code"],
    icon: GraduationCap,
    accent: "bg-[#FFF3E8] text-[#E9680C]",
  },
  {
    role: "RESTAURANT",
    title: "Restaurant Partner",
    email: "restaurant@example.test",
    password: import.meta.env.VITE_DEMO_RESTAURANT_PASSWORD || "RestaurantDemo@123",
    description:
      "Inspect aggregated campus demands, publish tiered bulk offers, and manage kitchen prep batches.",
    highlights: ["Campus demand inbox", "5-tier offer builder", "Kitchen batch queue"],
    icon: ChefHat,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    role: "DELIVERY",
    title: "Delivery Partner",
    email: "delivery@example.test",
    password: import.meta.env.VITE_DEMO_DELIVERY_PASSWORD || "DeliveryDemo@123",
    description:
      "Accept consolidated hostel-gate trips, track 15-meal capacity, and verify student handovers.",
    highlights: ["Consolidated trips", "Parcel code check", "Rider earnings"],
    icon: Truck,
    accent: "bg-sky-50 text-sky-700",
  },
  {
    role: "ADMIN",
    title: "Platform Administrator",
    email: "admin@example.test",
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || "AdminDemo@123",
    description:
      "Monitor live pricing thresholds, order batches, settlements, and campus-wide marketplace health.",
    highlights: ["Pricing monitor", "Batch & trip oversight", "Settlement ledger"],
    icon: ShieldCheck,
    accent: "bg-violet-50 text-violet-700",
  },
];

function DemoRoleModalInner({
  onClose,
}: {
  onClose: () => void;
}) {
  const { login } = useAuth();
  const inRouter = useInRouterContext();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<RoleName | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleExplore = async (card: DemoRoleCard) => {
    setErrorMsg(null);
    setLoadingRole(card.role);
    try {
      let user;
      try {
        user = await login({ email: card.email, password: card.password });
      } catch {
        await new Promise((r) => setTimeout(r, 600));
        user = await login({ email: card.email, password: card.password });
      }
      onClose();
      const target = getRoleDashboardPath(user.role);
      if (inRouter) navigate(target);
      else window.location.assign(target);
    } catch {
      setErrorMsg(
        "The live demo server is waking up or unavailable. You can retry in a few seconds or use Sign In.",
      );
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E8] px-3 py-1 text-xs font-bold text-[#E9680C]">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Competition Demo
            </span>
            <h2 id="demo-modal-title" className="mt-2 text-2xl font-extrabold text-[#18181B]">
              Choose a role to explore ReverseMenu
            </h2>
            <p className="mt-1 text-sm text-[#71717A]">
              One-click isolated demonstration sessions with synthetic campus data — no registration
              required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo selector"
            className="rounded-xl border border-[#E5E7EB] p-2 text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {DEMO_ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isBusy = loadingRole === card.role;
            return (
              <div
                key={card.role}
                className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-5 transition hover:border-[#FC8019] hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#18181B]">{card.title}</h3>
                      <p className="text-xs text-[#71717A]">Synthetic demo session</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#52525B]">{card.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {card.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loadingRole !== null}
                  onClick={() => void handleExplore(card)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FC8019] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#E9680C] disabled:opacity-60"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                    </>
                  ) : (
                    <>
                      Explore Demo <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-center text-xs text-[#71717A]">
          All demo accounts run in an isolated sandbox with synthetic students, payments, and
          deliveries.
        </p>
      </div>
    </div>
  );
}

export function DemoRoleModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;
  if (typeof document === "undefined") return <DemoRoleModalInner onClose={onClose} />;
  return createPortal(<DemoRoleModalInner onClose={onClose} />, document.body);
}

export function SwitchDemoRoleButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-[#FFD6B0] bg-[#FFF3E8] px-3 py-1.5 text-xs font-bold text-[#D95700] transition hover:bg-[#FFE6CE] ${className}`}
      >
        <Sparkles className="h-3.5 w-3.5" />
        Switch Demo Role
      </button>
      {open && <DemoRoleModal isOpen={open} onClose={() => setOpen(false)} />}
    </>
  );
}
