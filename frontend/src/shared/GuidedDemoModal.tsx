import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  TrendingDown,
  Truck,
  X,
} from "lucide-react";

interface WalkthroughStep {
  step: number;
  title: string;
  actor: string;
  metric: string;
  summary: string;
  detail: string;
  icon: typeof GraduationCap;
}

const STEPS: WalkthroughStep[] = [
  {
    step: 1,
    title: "Student requests a vegetarian thali under ₹85",
    actor: "Student App",
    metric: "Max cap ₹85 (Private)",
    summary: "Asha types: \"Vegetarian thali under ₹85 at 8 pm\" at Hostel Gate.",
    detail:
      "Her maximum budget stays private — never shared with restaurants or other students.",
    icon: GraduationCap,
  },
  {
    step: 2,
    title: "42 matching students are discovered",
    actor: "Demand Matching",
    metric: "42 peers matched",
    summary: "Compatibility scoring clusters students with matching food, diet, time, and gate.",
    detail:
      "Mandatory dietary and campus pickup-point rules ensure only compatible orders cluster together.",
    icon: Sparkles,
  },
  {
    step: 3,
    title: "Student joins, bringing participation to 43",
    actor: "Live Demand Room",
    metric: "43 participants",
    summary: "Asha joins the existing Hostel Gate demand room instead of creating a duplicate.",
    detail: "Total active demand reaches 43 meals in one unified campus batch.",
    icon: TrendingDown,
  },
  {
    step: 4,
    title: "Restaurant offers a meal at ₹84",
    actor: "Restaurant Partner",
    metric: "₹84/meal (Tier 40+)",
    summary: "Demo Kitchen A publishes a 5-tier Maharaja Veg Thali offer (reference price ₹129).",
    detail: "With 43 students joined, the 40+ tier at ₹84/meal is immediately unlocked.",
    icon: ChefHat,
  },
  {
    step: 5,
    title: "Seven conditional students join",
    actor: "Conditional Commitments",
    metric: "43 + 7 = 50 meals",
    summary: "Seven students commit conditionally with a ₹80 max budget — waiting for ₹79.",
    detail:
      "Conditional students only lock in if the group reaches the next price tier within their budget.",
    icon: Clock,
  },
  {
    step: 6,
    title: "Price unlocks at ₹79",
    actor: "Dynamic Pricing Engine",
    metric: "₹79/meal unlocked!",
    summary: "Reaching 50 meals unlocks the lowest tier (₹79), saving ₹50 off the ₹129 reference.",
    detail: "All 50 participants automatically pay the lower ₹79 rate when the batch locks.",
    icon: CheckCircle2,
  },
  {
    step: 7,
    title: "50 meals enter kitchen preparation",
    actor: "Kitchen Batch Queue",
    metric: "50/60 capacity used",
    summary: "The restaurant prepares 50 identical thalis in one predictable, zero-waste batch.",
    detail: "Shared kitchen capacity is reserved across preparation windows to prevent overbooking.",
    icon: ChefHat,
  },
  {
    step: 8,
    title: "Four consolidated trips are created",
    actor: "Consolidated Delivery",
    metric: "4 trips (15, 15, 15, 5)",
    summary: "Instead of 50 separate rider dispatches, orders route in 4 Hostel Gate trips.",
    detail: "Each rider carries up to 15 meals per trip with per-student parcel verification.",
    icon: Truck,
  },
  {
    step: 9,
    title: "Campus collection is completed",
    actor: "Parcel Handover",
    metric: "50/50 collected",
    summary: "Each student presents their private parcel code to confirm individual collection.",
    detail: "Verification codes remain private to each student until handover.",
    icon: CheckCircle2,
  },
  {
    step: 10,
    title: "Final business impact",
    actor: "One Campus. Four Winners.",
    metric: "₹2,500 collective savings",
    summary:
      "Students save ₹50 each (₹2,500 total), Kitchen earns ₹700 contribution on ₹3,950 gross.",
    detail:
      "Delivery drops from 50 trips to 4, while Swiggy captures ₹3,950 gross order value and repeat demand.",
    icon: Sparkles,
  },
];

export function GuidedDemoModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[index];
  const Icon = current.icon;
  const pct = Math.round(((index + 1) / STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-demo-title"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E8] px-3 py-1 text-xs font-bold text-[#E9680C]">
              <Play className="h-3 w-3" /> 60-Second Guided Walkthrough
            </span>
            <h2 id="guided-demo-title" className="mt-2 text-xl font-extrabold text-[#18181B]">
              Step {current.step} of {STEPS.length}: {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close walkthrough"
            className="rounded-xl border border-[#E5E7EB] p-2 text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FC8019] to-emerald-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-6 rounded-2xl border border-[#FFE1C7] bg-[#FFF9F4] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E9680C]">
                  {current.actor}
                </p>
                <p className="text-lg font-extrabold text-[#18181B]">{current.metric}</p>
              </div>
            </div>
            <span className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold text-[#52525B]">
              Simulated Scenario
            </span>
          </div>

          <p className="mt-4 text-base font-semibold text-[#18181B]">{current.summary}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{current.detail}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-[#71717A] hover:bg-zinc-100"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={() => setIndex(0)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#71717A] hover:bg-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Replay
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#18181B] hover:bg-zinc-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>
            {index < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FC8019] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#E9680C]"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                Done <CheckCircle2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#71717A]">
          Simulated demonstration with synthetic participants and illustrative transactions.
        </p>
      </div>
    </div>
  );
}
