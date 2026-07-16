import { useMemo } from "react";
import { ChartTooltipContent, pickAxisTickLabels, TimeSeriesChart } from "../../components/ui/chart";
import { formatCurrency } from "../../lib/utils";
import { ChartCard } from "./ChartCard";
import { ChartTrendFooter, formatDateRange, seriesTrend } from "./chart-trend";
import type { DailyMetrics } from "./stats-data";

interface ARPPUChartProps {
  data: DailyMetrics[];
  loading: boolean;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
}

export function ARPPUChart({ data, loading, activeIndex, onActiveIndexChange }: ARPPUChartProps) {
  const points = useMemo(() => data.map((d) => ({ date: d.date, value: d.arppu })), [data]);
  const trend = useMemo(() => seriesTrend(data.map((d) => d.arppu)), [data]);

  return (
    <ChartCard
      title="ARPPU"
      description={`Showing ARPPU for the last ${data.length} day${data.length === 1 ? "" : "s"}`}
      loading={loading}
      footer={<ChartTrendFooter trend={trend} dateRangeLabel={formatDateRange(data.map((d) => d.date))} />}
    >
      <TimeSeriesChart
        data={points}
        color="var(--color-chart-arppu)"
        variant="area"
        smooth
        showGrid
        xAxisLabels={pickAxisTickLabels(points)}
        ariaLabel="Daily ARPPU over the selected period"
        activeIndex={activeIndex}
        onActiveIndexChange={onActiveIndexChange}
        renderTooltip={(point) => (
          <ChartTooltipContent
            date={point.date}
            rows={[
              { label: "ARPPU", value: formatCurrency(point.value) },
              { label: "Exact value", value: `$${point.value.toFixed(4)}` },
            ]}
          />
        )}
      />
    </ChartCard>
  );
}
