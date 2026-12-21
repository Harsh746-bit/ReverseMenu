import { useMemo } from "react";
import { ChefHat, Flame, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Card, EmptyState, StatCard } from "@/components";
import type { ForecastSummaryData } from "@/restaurant/types";
import { formatIndianNumber, formatShortIstDate } from "@/restaurant/utils/demandHelpers";

export function ForecastingPage({ forecast }: { forecast: ForecastSummaryData | undefined }) {
  const points = useMemo(
    () =>
      (forecast?.points ?? []).map((p) => ({
        ...p,
        dateLabel: formatShortIstDate(p.forecast_date),
      })),
    [forecast]
  );

  const { peakPoint, avgMeals, suggestedCapacity } = useMemo(() => {
    if (points.length === 0) {
      return { peakPoint: null, avgMeals: 0, suggestedCapacity: 0 };
    }
    const peak = points.reduce((best, cur) =>
      cur.predicted_meals > best.predicted_meals ? cur : best
    );
    const avg = Math.round(
      points.reduce((acc, p) => acc + p.predicted_meals, 0) / points.length
    );
    return {
      peakPoint: peak,
      avgMeals: avg,
      suggestedCapacity: Math.ceil(peak.predicted_meals * 1.1),
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <EmptyState
        title="No forecast data available"
        description="Demonstration demand forecasts will appear once the backend forecast service responds."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-[#2563EB]">
        <span>
          <strong>{forecast?.is_demo?"Synthetic estimates":"Demand estimates"}</strong> · Daily totals for planning only. Start preparation after payment confirmation.
          {forecast?.benchmark && <p>{forecast.benchmark.selected} · Test MAE {forecast.benchmark.test[forecast.benchmark.selected].mae.toFixed(2)} meals per category and period · WAPE {(forecast.benchmark.test[forecast.benchmark.selected].wape*100).toFixed(1)}%</p>}
        </span>
        {forecast?.is_demo && <Badge variant="info">Synthetic data</Badge>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Peak Demand Day"
          value={peakPoint ? `${formatIndianNumber(peakPoint.predicted_meals)} meals` : "—"}
          hint={peakPoint ? `${formatShortIstDate(peakPoint.forecast_date)} (${peakPoint.meal_window})` : ""}
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="7-Day Average Demand"
          value={`${formatIndianNumber(avgMeals)} meals/day`}
          hint="Projected daily volume"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Suggested Prep Capacity"
          value={`${formatIndianNumber(suggestedCapacity)} meals`}
          hint="Peak + 10% buffer"
          icon={<ChefHat className="h-4 w-4" />}
        />
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              Predicted Demand vs. Historical Average
            </h2>
            <p className="text-xs text-[#667085]">{forecast?.campus_name}</p>
          </div>
          <Badge variant="neutral">Demo Forecast</Badge>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#667085" }} />
              <YAxis tick={{ fontSize: 11, fill: "#667085" }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="predicted_meals"
                name="Predicted Meals"
                fill="#FC8019"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="historical_avg_meals"
                name="Historical Avg"
                fill="#667085"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
