import { useMemo } from "react";
import { ChartTooltipContent, pickAxisTickLabels, TimeSeriesChart } from "../../components/ui/chart";
import { formatCurrency } from "../../lib/utils";
import { ChartCard } from "./ChartCard";
import { ChartTrendFooter, formatDateRange, seriesTrend } from "./chart-trend";
import type { DailyMetrics } from "./stats-data";

interface RevenueChartProps {
  data: DailyMetrics[];
  loading: boolean;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
}

export function RevenueChart({ data, loading, activeIndex, onActiveIndexChange }: RevenueChartProps) {
  const points = useMemo(() => data.map((d) => ({ date: d.date, value: d.revenue })), [data]);
  const trend = useMemo(() => seriesTrend(data.map((d) => d.revenue)), [data]);

  return (
    <ChartCard
      title="Revenue"
      description={`Showing revenue for the last ${data.length} day${data.length === 1 ? "" : "s"}`}
      loading={loading}
      footer={<ChartTrendFooter trend={trend} dateRangeLabel={formatDateRange(data.map((d) => d.date))} />}
    >
      <TimeSeriesChart
        data={points}
        color="var(--color-chart-revenue)"
        variant="area"
        showGrid
        xAxisLabels={pickAxisTickLabels(points)}
        ariaLabel="Daily revenue over the selected period"
        activeIndex={activeIndex}
        onActiveIndexChange={onActiveIndexChange}
        renderTooltip={(point, index) => {
          const previous = index > 0 ? data[index - 1].revenue : null;
          const growthPct = previous ? ((point.value - previous) / previous) * 100 : null;
          return (
            <ChartTooltipContent
              date={point.date}
              rows={[
                { label: "Revenue", value: formatCurrency(point.value) },
                {
                  label: "Growth",
                  value: growthPct === null ? "—" : `${growthPct >= 0 ? "+" : ""}${growthPct.toFixed(1)}%`,
                  tone: growthPct === null ? "neutral" : growthPct >= 0 ? "positive" : "negative",
                },
              ]}
            />
          );
        }}
      />
    </ChartCard>
  );
}
