import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChefHat,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import thaliImg from "@/assets/thali-hero.svg";
import { Badge, Button, Card, ProgressBar } from "@/components";
import { formatInr } from "@/utils/format";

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
  const referencePrice = 129;
  const maxCapacity = 60;
  const { currentPrice, nextThreshold, nextPrice } = computeSimulatedPrice(participants);
  const savingsPerMeal = referencePrice - currentPrice;

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#18181B]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#18181B]">ReverseMenu</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#71717A] md:flex">
            <a href="#how-it-works" className="hover:text-[#18181B] transition-colors">
              How It Works
            </a>
            <a href="#for-students" className="hover:text-[#18181B] transition-colors">
              For Students
            </a>
            <a href="#for-restaurants" className="hover:text-[#18181B] transition-colors">
              For Restaurants
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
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

            <p className="max-w-xl text-base leading-relaxed text-[#71717A] sm:text-lg">
              Create a meal demand, invite your campus and unlock better prices together.
              Restaurants compete with volume-tiered offers while no student ever pays above their
              authorized budget.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/login">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Get Started
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E5E7EB] pt-6">
              <div>
                <p className="text-xs font-medium text-[#71717A]">Campus Focus</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Hostels &amp; PGs</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#71717A]">Budget Protection</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Strict Max Cap</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#71717A]">Delivery Model</p>
                <p className="mt-0.5 text-sm font-bold text-[#18181B]">Consolidated Batches</p>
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
            <Card className="overflow-hidden border-[#E5E7EB] p-0 shadow-elevated">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FFF3E8] px-5 py-3">
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-[#E9680C]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E9680C]">
                    Illustrative Price-Unlock Simulator
                  </span>
                </div>
                <Badge variant="neutral">Demo Preview</Badge>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={thaliImg}
                    alt="Maharaja Veg Thali"
                    className="h-28 w-full rounded-xl object-cover border border-[#E5E7EB] sm:w-40 shrink-0"
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#18181B]">Maharaja Veg Thali</h2>
                      <Badge variant="success">Pure Veg</Badge>
                    </div>
                    <p className="text-xs text-[#71717A]">
                      Paneer Masala, Dal Tadka, 3 Rotis, Jeera Rice, Raita &amp; Gulab Jamun
                    </p>
                    <div className="flex items-baseline gap-2.5 pt-1">
                      <span className="text-2xl font-extrabold text-[#18181B]">
                        {formatInr(currentPrice)}
                      </span>
                      <span className="text-sm text-[#71717A] line-through">
                        {formatInr(referencePrice)}
                      </span>
                      <Badge variant="orange">Save {formatInr(savingsPerMeal)}/meal</Badge>
                    </div>
                  </div>
                </div>

                <ProgressBar
                  value={participants}
                  max={nextThreshold ?? maxCapacity}
                  label={
                    nextThreshold
                      ? `${participants} joined • ${nextThreshold - participants} more to unlock ${formatInr(nextPrice ?? currentPrice)}`
                      : `${participants} joined • Lowest tier (${formatInr(currentPrice)}) unlocked!`
                  }
                />

                <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F8F9FB] p-3.5 text-center border border-[#E5E7EB]">
                  <div>
                    <p className="text-[11px] font-medium text-[#71717A]">Participants</p>
                    <p className="text-base font-bold text-[#18181B]">{participants}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#71717A]">Next Threshold</p>
                    <p className="text-base font-bold text-[#18181B]">
                      {nextThreshold ? `${nextThreshold} meals` : "Max Tier"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#71717A]">Next Target Price</p>
                    <p className="text-base font-bold text-[#16A34A]">
                      {nextPrice ? formatInr(nextPrice) : formatInr(currentPrice)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#71717A]">
                    <label htmlFor="sim-slider">Adjust simulated campus participation (10–60)</label>
                    <span className="font-semibold text-[#18181B]">{participants} students</span>
                  </div>
                  <input
                    id="sim-slider"
                    type="range"
                    min={10}
                    max={60}
                    value={participants}
                    onChange={(e) => setParticipants(Number(e.target.value))}
                    className="w-full accent-[#FC8019] cursor-pointer"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setParticipants(43)}
                      >
                        Reset (43)
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setParticipants(50)}
                      >
                        Simulate +7 Conditional (50)
                      </Button>
                    </div>
                    <span className="text-[11px] text-[#71717A]">
                      Illustrative only — not a live transaction
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-[#E5E7EB] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="orange">How ReverseMenu Works</Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-3xl">
              From individual cravings to collective campus savings
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { step: "01", title: "Tell us what you want", desc: "Post your meal type, dietary preference, and maximum budget." },
              { step: "02", title: "Join similar students", desc: "Compatible hostel and PG requests cluster into a demand batch." },
              { step: "03", title: "Receive restaurant offers", desc: "Nearby kitchens bid with volume-based tiered pricing." },
              { step: "04", title: "Unlock lower prices", desc: "As conditional & regular joins hit thresholds, everyone pays less." },
              { step: "05", title: "Collect at campus", desc: "Consolidated delivery arrives at your Hostel Gate or Main Gate." },
            ].map((item) => (
              <Card key={item.step} className="flex flex-col gap-2.5 bg-[#F8F9FB]">
                <span className="text-xs font-extrabold text-[#FC8019]">STEP {item.step}</span>
                <h3 className="text-base font-bold text-[#18181B]">{item.title}</h3>
                <p className="text-sm text-[#71717A]">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Student & Restaurant Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card id="for-students" className="space-y-4 p-6">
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
                { icon: <Wallet className="h-4 w-4 text-[#FC8019]" />, title: "Affordable meals", desc: "Volume tiers bring down per-meal costs significantly." },
                { icon: <UtensilsCrossed className="h-4 w-4 text-[#FC8019]" />, title: "Flexible food choices", desc: "Express cravings instead of picking from fixed menus." },
                { icon: <ShieldCheck className="h-4 w-4 text-[#FC8019]" />, title: "Transparent budgets", desc: "Never get charged above your authorized spending cap." },
                { icon: <Users className="h-4 w-4 text-[#FC8019]" />, title: "Collective savings", desc: "Conditional joins help unlock the next tier for everyone." },
              ].map((b) => (
                <li key={b.title} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#18181B]">
                    {b.icon}
                    <span>{b.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#71717A]">{b.desc}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card id="for-restaurants" className="space-y-4 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#FC8019]">
                <ChefHat className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#18181B]">For Restaurants</h2>
                <p className="text-sm text-[#71717A]">Turn campus demand into predictable bulk batches</p>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: <Users className="h-4 w-4 text-[#FC8019]" />, title: "Predictable demand", desc: "See aggregated campus meal counts before cooking starts." },
                { icon: <ChefHat className="h-4 w-4 text-[#FC8019]" />, title: "Bulk preparation", desc: "Prepare 50+ identical thalis in one efficient kitchen batch." },
                { icon: <TrendingDown className="h-4 w-4 text-[#FC8019]" />, title: "Better capacity use", desc: "Fill off-peak kitchen capacity with guaranteed minimums." },
                { icon: <MapPin className="h-4 w-4 text-[#FC8019]" />, title: "Increased orders", desc: "Single-point campus drops reduce last-mile delivery friction." },
              ].map((b) => (
                <li key={b.title} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#18181B]">
                    {b.icon}
                    <span>{b.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#71717A]">{b.desc}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-bold text-[#18181B]">ReverseMenu</p>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Competition prototype for Swiggy Food for Thought 2.0. Not an official Swiggy product or operational partnership.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-[#71717A]">
            <a href="#how-it-works" className="hover:text-[#18181B]">How It Works</a>
            <Link to="/login" className="hover:text-[#18181B]">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
