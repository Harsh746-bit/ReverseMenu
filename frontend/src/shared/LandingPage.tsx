import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  GraduationCap,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  Truck,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { getDishImage } from "@/restaurant/assets/foodImages";
import { Badge, Button, Card } from "@/components";
import { formatInr } from "@/utils/format";
import { DemoRoleModal } from "./DemoPortal";
import { GuidedDemoModal } from "./GuidedDemoModal";

const TIERS = [
  { min: 10, price: 109 },
  { min: 20, price: 99 },
  { min: 30, price: 89 },
  { min: 40, price: 84 },
  { min: 50, price: 79 },
];

function computeSimulatedPrice(participants: number): {
  currentPrice: number;
  nextThreshold: number | null;
  nextPrice: number | null;
} {
  let currentPrice = 129;
  let nextThreshold: number | null = TIERS[0].min;
  let nextPrice: number | null = TIERS[0].price;

  for (let i = 0; i < TIERS.length; i += 1) {
    if (participants >= TIERS[i].min) {
      currentPrice = TIERS[i].price;
      const next = TIERS[i + 1];
      nextThreshold = next ? next.min : null;
      nextPrice = next ? next.price : null;
    }
  }
  return { currentPrice, nextThreshold, nextPrice };
}

export function LandingPage() {
  const [participants, setParticipants] = useState<number>(43);
  const [demoOpen, setDemoOpen] = useState(false);
  const [guidedOpen, setGuidedOpen] = useState(false);

  const referencePrice = 129;
  const maxUnlockParticipants = 50;
  const maxCapacity = 60;
  const { currentPrice, nextThreshold, nextPrice } = computeSimulatedPrice(participants);
  const savingsPerMeal = referencePrice - currentPrice;
  const collectiveSavings = participants * savingsPerMeal;
  const unlockPct = Math.min(100, Math.round((participants / maxUnlockParticipants) * 100));
  const lowestUnlocked = participants >= maxUnlockParticipants;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFAF5] text-[#18181B]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#EFE4DA] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#18181B]">ReverseMenu</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#71717A] lg:flex">
            <a href="#how-it-works" className="hover:text-[#18181B] transition-colors">
              How It Works
            </a>
            <a href="#business-impact" className="hover:text-[#18181B] transition-colors">
              Business Impact
            </a>
            <a href="#for-students" className="hover:text-[#18181B] transition-colors">
              For Students
            </a>
            <a href="#for-restaurants" className="hover:text-[#18181B] transition-colors">
              For Restaurants
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="hidden sm:inline-flex">
              <Button variant="outline" size="sm">
                Register
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setDemoOpen(true)}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Explore Live Demo
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6 lg:col-span-6"
          >
            <Badge variant="orange" className="px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Your Demand. Your Budget. Better Prices Together.
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#18181B] sm:text-5xl sm:leading-[1.12]">
              What if your food got cheaper as more students joined?
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#52525B] sm:text-lg">
              Students post what they want to eat and their private max budget. Nearby kitchens
              compete with volume-tiered offers, and every campus batch delivers together to your
              hostel gate.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={() => setDemoOpen(true)}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Explore Live Demo
              </Button>
              <a href="#how-it-works">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </a>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setGuidedOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[#FFD6B0] bg-[#FFF3E8] px-4 py-2 text-xs font-bold text-[#D95700] transition hover:bg-[#FFE6CE]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Experience ReverseMenu in 60 Seconds
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#EFE4DA] pt-5">
              <div>
                <p className="text-xs font-medium text-[#71717A]">Campus Focus</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Hostels &amp; Gates</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#71717A]">Budget Protection</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Private Max Cap</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#71717A]">Delivery Model</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Consolidated Trips</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Price Unlock Simulator */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <Card className="overflow-hidden border-[#EFE4DA] bg-white p-0 shadow-elevated">
              <div className="flex items-center justify-between border-b border-[#EFE4DA] bg-[#FFF3E8] px-5 py-3">
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-[#E9680C]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E9680C]">
                    Illustrative Price-Unlock Simulator
                  </span>
                </div>
                <Badge variant={lowestUnlocked ? "success" : "neutral"}>
                  {lowestUnlocked ? "Lowest price unlocked" : "Simulated Preview"}
                </Badge>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={getDishImage("Maharaja Veg Thali")}
                    alt="Maharaja Veg Thali served with paneer, dal, rotis, and rice"
                    className="h-28 w-full shrink-0 rounded-xl border border-[#EFE4DA] object-cover sm:w-40"
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#18181B]">Maharaja Veg Thali</h2>
                      <Badge variant="success">Pure Veg</Badge>
                    </div>
                    <p className="text-xs text-[#71717A]">
                      Paneer Masala, Dal Tadka, 3 Rotis, Jeera Rice, Raita &amp; Gulab Jamun
                    </p>
                    <div className="flex flex-wrap items-baseline gap-2 pt-1">
                      <span className="text-2xl font-extrabold text-[#18181B] transition-all">
                        {formatInr(currentPrice)}
                      </span>
                      <span className="text-xs font-medium text-[#71717A]">per meal</span>
                      <span className="text-sm text-[#71717A] line-through">
                        {formatInr(referencePrice)}
                      </span>
                      <Badge variant="orange">{formatInr(savingsPerMeal)} individual savings</Badge>
                    </div>
                  </div>
                </div>

                {/* Independent Price-Unlock Progress vs Kitchen Capacity */}
                <div className="space-y-3 rounded-2xl border border-[#EFE4DA] bg-[#FFFAF5] p-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#18181B]">
                        Price-unlock progress: {unlockPct}% price unlock
                      </span>
                      <span className={lowestUnlocked ? "text-emerald-700" : "text-[#E9680C]"}>
                        {lowestUnlocked
                          ? "Lowest price unlocked!"
                          : `${nextThreshold ? nextThreshold - participants : 0} more to unlock ${formatInr(nextPrice ?? 79)}`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE4DA]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          lowestUnlocked ? "bg-emerald-600" : "bg-[#FC8019]"
                        }`}
                        style={{ width: `${unlockPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#52525B]">
                    <span>
                      Kitchen capacity:{" "}
                      <strong className="text-[#18181B]">
                        {participants}/{maxCapacity} kitchen capacity
                      </strong>
                    </span>
                    <span>
                      Collective savings:{" "}
                      <strong className="text-emerald-700">
                        {formatInr(collectiveSavings)} collective savings
                      </strong>
                    </span>
                  </div>
                </div>

                {lowestUnlocked && (
                  <motion.div
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800"
                  >
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      100% price unlock — ₹79 per meal unlocked!
                    </span>
                    <span>₹50 saved/student</span>
                  </motion.div>
                )}

                {/* Interactive Pricing Ladder */}
                <div className="grid grid-cols-5 gap-1.5">
                  {TIERS.map((tier) => {
                    const reached = participants >= tier.min;
                    return (
                      <button
                        key={tier.min}
                        type="button"
                        onClick={() => setParticipants(tier.min)}
                        className={`rounded-xl border px-1.5 py-2 text-center transition ${
                          reached
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-[#EFE4DA] bg-[#F8F9FB] text-[#52525B] hover:border-[#FC8019]"
                        }`}
                      >
                        <span className="block text-[11px] font-semibold">{tier.min}</span>
                        <span className="block text-xs font-extrabold">{formatInr(tier.price)}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#71717A]">
                    <label htmlFor="sim-slider">Adjust simulated participation (10–60)</label>
                    <span className="font-semibold text-[#18181B]">{participants} students</span>
                  </div>
                  <input
                    id="sim-slider"
                    type="range"
                    min={10}
                    max={60}
                    value={participants}
                    onChange={(e) => setParticipants(Number(e.target.value))}
                    className="w-full cursor-pointer accent-[#FC8019]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => setParticipants(43)}>
                        Reset (43)
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setParticipants((p) => (p === 43 ? 50 : Math.min(60, p + 7)))}
                      >
                        Simulate 7 Students Joining
                      </Button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#71717A]">
                    <strong>Conditional joining:</strong> 7 students commit only if the group hits
                    ₹79. Simulated preview — not a live payment.
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-[#EFE4DA] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="orange">How ReverseMenu Works</Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-3xl">
              From individual cravings to collective campus savings
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                step: "01",
                title: "Tell us what you want",
                desc: "Post your meal type, dietary preference, and private maximum budget.",
              },
              {
                step: "02",
                title: "Join similar students",
                desc: "Compatible hostel requests cluster into one shared campus batch.",
              },
              {
                step: "03",
                title: "Receive restaurant offers",
                desc: "Nearby kitchens compete with volume-based tiered pricing.",
              },
              {
                step: "04",
                title: "Unlock lower prices",
                desc: "As conditional & regular joins hit thresholds, everyone pays less.",
              },
              {
                step: "05",
                title: "Collect at campus",
                desc: "Consolidated delivery arrives at your Hostel Gate or Main Gate.",
              },
            ].map((item) => (
              <Card key={item.step} className="flex flex-col gap-2.5 bg-[#FFFAF5] border-[#EFE4DA]">
                <span className="text-xs font-extrabold text-[#FC8019]">STEP {item.step}</span>
                <h3 className="text-base font-bold text-[#18181B]">{item.title}</h3>
                <p className="text-sm text-[#52525B]">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Business Impact Section: One campus. Four winners. */}
      <section id="business-impact" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <Badge variant="orange">Illustrative 50-Meal Batch Economics</Badge>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-3xl">
            One campus. Four winners.
          </h2>
          <p className="mt-2 text-sm text-[#52525B]">
            Illustrative calculations based on a 50-meal campus thali batch at ₹79/meal (vs.
            ₹129 reference price) with 15-meal rider capacity.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-[#EFE4DA] bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#E9680C] font-bold text-sm">
              <GraduationCap className="h-4 w-4" /> Students
            </div>
            <p className="text-2xl font-extrabold text-[#18181B]">₹50 saved / student</p>
            <p className="text-xs text-[#52525B]">
              <strong>₹2,500</strong> collective reference savings across 50 students (₹79 vs ₹129).
            </p>
          </Card>

          <Card className="border-[#EFE4DA] bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <ChefHat className="h-4 w-4" /> Restaurant
            </div>
            <p className="text-2xl font-extrabold text-[#18181B]">50 predictable orders</p>
            <p className="text-xs text-[#52525B]">
              <strong>₹700</strong> contribution before fixed overheads on one unified kitchen batch.
            </p>
          </Card>

          <Card className="border-[#EFE4DA] bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-sky-700 font-bold text-sm">
              <Truck className="h-4 w-4" /> Delivery
            </div>
            <p className="text-2xl font-extrabold text-[#18181B]">4 consolidated trips</p>
            <p className="text-xs text-[#52525B]">
              50 meals delivered in 4 Hostel Gate drops (assumed capacity of 15 meals per trip).
            </p>
          </Card>

          <Card className="border-[#EFE4DA] bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-violet-700 font-bold text-sm">
              <Store className="h-4 w-4" /> Swiggy
            </div>
            <p className="text-2xl font-extrabold text-[#18181B]">₹3,950 gross order value</p>
            <p className="text-xs text-[#52525B]">
              Drives potential repeat orders and potential commission revenue (gross value is not
              platform revenue).
            </p>
          </Card>
        </div>

        {/* Comparison Table */}
        <Card className="mt-8 min-w-0 overflow-hidden border-[#EFE4DA] bg-white p-0">
          <div className="border-b border-[#EFE4DA] bg-[#FFF8F2] px-5 py-3.5">
            <h3 className="text-sm font-bold text-[#18181B]">
              Traditional Food Delivery vs. ReverseMenu
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EFE4DA] bg-[#FFFAF5] text-xs uppercase text-[#71717A]">
                <tr>
                  <th className="px-5 py-3">Dimension</th>
                  <th className="px-5 py-3">Traditional Food Delivery</th>
                  <th className="px-5 py-3 text-[#E9680C]">ReverseMenu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4DA]">
                <tr>
                  <td className="px-5 py-3 font-semibold">Pricing</td>
                  <td className="px-5 py-3 text-[#52525B]">Fixed individual menu price (₹129)</td>
                  <td className="px-5 py-3 font-semibold text-emerald-700">
                    Dynamic volume tiers down to ₹79
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-semibold">Kitchen Prep</td>
                  <td className="px-5 py-3 text-[#52525B]">50 fragmented ad-hoc tickets</td>
                  <td className="px-5 py-3 font-semibold text-[#18181B]">
                    1 predictable 50-meal batch
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-semibold">Last-Mile Trips</td>
                  <td className="px-5 py-3 text-[#52525B]">Up to 50 separate rider trips</td>
                  <td className="px-5 py-3 font-semibold text-[#18181B]">
                    4 consolidated hostel-gate trips
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-semibold">Student Budget</td>
                  <td className="px-5 py-3 text-[#52525B]">No conditional price protection</td>
                  <td className="px-5 py-3 font-semibold text-[#18181B]">
                    Private max cap + conditional join
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#EFE4DA] bg-[#FFFAF5] px-5 py-2.5 text-[11px] text-[#71717A]">
            Illustrative competition assumptions: ₹129 reference price, ₹79 unlocked price, ₹48
            variable meal cost, ₹10 fee, ₹5 delivery, ₹2 tax.
          </div>
        </Card>
      </section>

      {/* Student & Restaurant Benefits */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card id="for-students" className="space-y-4 border-[#EFE4DA] bg-white p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#FC8019]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#18181B]">For Students</h2>
                <p className="text-sm text-[#71717A]">Built for hostels, PGs, and campus budgets</p>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: <Wallet className="h-4 w-4 text-[#FC8019]" />,
                  title: "Affordable meals",
                  desc: "Volume tiers bring down per-meal costs significantly.",
                },
                {
                  icon: <UtensilsCrossed className="h-4 w-4 text-[#FC8019]" />,
                  title: "Flexible food choices",
                  desc: "Express cravings instead of picking from fixed menus.",
                },
                {
                  icon: <ShieldCheck className="h-4 w-4 text-[#FC8019]" />,
                  title: "Transparent budgets",
                  desc: "Never get charged above your authorized spending cap.",
                },
                {
                  icon: <Users className="h-4 w-4 text-[#FC8019]" />,
                  title: "Collective savings",
                  desc: "Conditional joins help unlock the next tier for everyone.",
                },
              ].map((b) => (
                <li key={b.title} className="rounded-xl border border-[#EFE4DA] bg-[#FFFAF5] p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                    {b.icon}
                    <span>{b.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#52525B]">{b.desc}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card id="for-restaurants" className="space-y-4 border-[#EFE4DA] bg-white p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#FC8019]">
                <ChefHat className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#18181B]">For Restaurants</h2>
                <p className="text-sm text-[#71717A]">
                  Turn campus demand into predictable bulk batches
                </p>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: <Users className="h-4 w-4 text-[#FC8019]" />,
                  title: "Predictable demand",
                  desc: "See aggregated campus meal counts before cooking starts.",
                },
                {
                  icon: <ChefHat className="h-4 w-4 text-[#FC8019]" />,
                  title: "Bulk preparation",
                  desc: "Prepare 50+ identical thalis in one efficient kitchen batch.",
                },
                {
                  icon: <TrendingDown className="h-4 w-4 text-[#FC8019]" />,
                  title: "Better capacity use",
                  desc: "Fill off-peak kitchen capacity with guaranteed minimums.",
                },
                {
                  icon: <MapPin className="h-4 w-4 text-[#FC8019]" />,
                  title: "Increased orders",
                  desc: "Single-point campus drops reduce last-mile delivery friction.",
                },
              ].map((b) => (
                <li key={b.title} className="rounded-xl border border-[#EFE4DA] bg-[#FFFAF5] p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                    {b.icon}
                    <span>{b.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#52525B]">{b.desc}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EFE4DA] bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-bold text-[#18181B]">ReverseMenu</p>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Competition prototype for Swiggy Food for Thought 2.0. Not an official Swiggy product
              or operational partnership.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#71717A]">
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="font-semibold text-[#E9680C] hover:underline"
            >
              Explore Live Demo
            </button>
            <a href="#how-it-works" className="hover:text-[#18181B]">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#18181B]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#18181B]">
              Register
            </Link>
          </div>
        </div>
      </footer>

      <DemoRoleModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} />
      <GuidedDemoModal isOpen={guidedOpen} onClose={() => setGuidedOpen(false)} />
    </div>
  );
}
