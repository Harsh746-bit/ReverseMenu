import { useState } from "react";
import { AlertTriangle, Calculator } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Card, Input, StatCard } from "@/components";

export function ProfitabilityPage() {
  const [sellingPriceRupees, setSellingPriceRupees] = useState("79");
  const [payoutRupees, setPayoutRupees] = useState("62");
  const [ingredientCostRupees, setIngredientCostRupees] = useState("34");
  const [packagingCostRupees, setPackagingCostRupees] = useState("8");
  const [additionalCostRupees, setAdditionalCostRupees] = useState("6");
  const [quantity, setQuantity] = useState(50);

  const selling = Math.max(0, Number(sellingPriceRupees) || 0);
  const payout = Math.max(0, Number(payoutRupees) || 0);
  const ingredient = Math.max(0, Number(ingredientCostRupees) || 0);
  const packaging = Math.max(0, Number(packagingCostRupees) || 0);
  const additional = Math.max(0, Number(additionalCostRupees) || 0);

  const variableCostPerMeal = ingredient + packaging + additional;
  const contributionPerMeal = payout - variableCostPerMeal;
  const totalPayout = payout * quantity;
  const totalVariableCost = variableCostPerMeal * quantity;
  const totalContribution = contributionPerMeal * quantity;
  const marginPct = payout > 0 ? Number(((contributionPerMeal / payout) * 100).toFixed(2)) : 0;

  const costBreakdownData = [
    { name: "Ingredients", amount: ingredient * quantity },
    { name: "Packaging", amount: packaging * quantity },
    { name: "Other Var.", amount: additional * quantity },
    { name: "Contribution", amount: Math.max(0, totalContribution) },
  ];

  const tierComparison = [10, 20, 30, 40, 50, 60].map((qty) => ({
    qty,
    totalPayout: payout * qty,
    totalVarCost: variableCostPerMeal * qty,
    totalContribution: contributionPerMeal * qty,
  }));

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#FC8019]" />
            <div>
              <h2 className="text-base font-bold text-[#101828]">
                Restaurant Contribution Margin Calculator
              </h2>
              <p className="text-xs text-[#667085]">
                Calculates contribution before fixed kitchen overheads (rent, staff salaries, utilities).
              </p>
            </div>
          </div>
          <Badge variant={contributionPerMeal > 0 ? "success" : "error"}>
            {contributionPerMeal > 0 ? "Positive Contribution" : "Loss / Break-Even"}
          </Badge>
        </div>

        {(payout === 0 || contributionPerMeal <= 0) && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#DC2626]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {payout === 0
                ? "Restaurant payout is ₹0. Margin percentage is safely clamped to 0%."
                : "Variable cost meets or exceeds restaurant payout. This batch is currently loss-making."}
            </span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Student Price (₹)"
            type="number"
            min={0}
            value={sellingPriceRupees}
            onChange={(e) => setSellingPriceRupees(e.target.value)}
          />
          <Input
            label="Restaurant Payout (₹)"
            type="number"
            min={0}
            value={payoutRupees}
            onChange={(e) => setPayoutRupees(e.target.value)}
          />
          <Input
            label="Ingredient Cost (₹)"
            type="number"
            min={0}
            value={ingredientCostRupees}
            onChange={(e) => setIngredientCostRupees(e.target.value)}
          />
          <Input
            label="Packaging Cost (₹)"
            type="number"
            min={0}
            value={packagingCostRupees}
            onChange={(e) => setPackagingCostRupees(e.target.value)}
          />
          <Input
            label="Additional Var Cost (₹)"
            type="number"
            min={0}
            value={additionalCostRupees}
            onChange={(e) => setAdditionalCostRupees(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <label htmlFor="qty-sim">Interactive Batch Quantity Simulator (1–100 meals)</label>
            <span className="font-bold text-[#101828]">{quantity} meals (₹{selling} student price)</span>
          </div>
          <input
            id="qty-sim"
            type="range"
            min={1}
            max={100}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="w-full accent-[#FC8019] cursor-pointer"
          />
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Payout" value={`₹${totalPayout}`} hint={`₹${payout}/meal`} />
        <StatCard
          label="Total Variable Cost"
          value={`₹${totalVariableCost}`}
          hint={`₹${variableCostPerMeal}/meal`}
        />
        <StatCard
          label="Contribution / Meal"
          value={`₹${contributionPerMeal}`}
          hint="Before fixed overheads"
        />
        <StatCard
          label="Total Contribution"
          value={`₹${totalContribution}`}
          hint={`Contribution margin: ${marginPct}%`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-6">
          <h3 className="text-base font-bold text-[#101828]">Batch Cost Breakdown</h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costBreakdownData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="amount" name="INR (₹)" fill="#FC8019" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-3 lg:col-span-6">
          <h3 className="text-base font-bold text-[#101828]">
            Tier-Wise Contribution (Explicit Payout Assumption: ₹{payout}/meal)
          </h3>
          <div className="overflow-x-auto rounded-xl border border-[#E4E7EC]">
            <table className="min-w-full divide-y divide-[#E4E7EC] text-left text-xs">
              <thead className="bg-[#F6F7FB]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold text-[#667085]">Batch Size</th>
                  <th className="px-3.5 py-2.5 font-semibold text-[#667085]">Total Payout</th>
                  <th className="px-3.5 py-2.5 font-semibold text-[#667085]">Var Cost</th>
                  <th className="px-3.5 py-2.5 font-semibold text-[#667085]">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] bg-white">
                {tierComparison.map((row) => (
                  <tr key={row.qty}>
                    <td className="px-3.5 py-2 font-bold">{row.qty} meals</td>
                    <td className="px-3.5 py-2">₹{row.totalPayout}</td>
                    <td className="px-3.5 py-2">₹{row.totalVarCost}</td>
                    <td className="px-3.5 py-2 font-bold text-[#047857]">₹{row.totalContribution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
