import { useMemo } from "react";
import { ChartTooltipContent, pickAxisTickLabels, TimeSeriesChart } from "../../components/ui/chart";
import { ChartCard } from "./ChartCard";
import { ChartTrendFooter, formatDateRange, seriesTrend } from "./chart-trend";
import type { DailyMetrics } from "./stats-data";

interface InstallsChartProps {
  data: DailyMetrics[];
  loading: boolean;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
}

export function InstallsChart({ data, loading, activeIndex, onActiveIndexChange }: InstallsChartProps) {
  const points = useMemo(() => data.map((d) => ({ date: d.date, value: d.installs })), [data]);
  const trend = useMemo(() => seriesTrend(data.map((d) => d.installs)), [data]);

  return (
    <ChartCard
      title="Installs"
      description={`Showing installs for the last ${data.length} day${data.length === 1 ? "" : "s"}`}
      loading={loading}
      footer={<ChartTrendFooter trend={trend} dateRangeLabel={formatDateRange(data.map((d) => d.date))} />}
    >
      <TimeSeriesChart
        data={points}
        color="var(--color-chart-installs)"
        variant="area"
        smooth
        showGrid
        xAxisLabels={pickAxisTickLabels(points)}
        ariaLabel="Daily installs over the selected period"
        activeIndex={activeIndex}
        onActiveIndexChange={onActiveIndexChange}
        renderTooltip={(point, index) => {
          const previous = index > 0 ? data[index - 1].installs : null;
          const diff = previous !== null ? point.value - previous : null;
          return (
            <ChartTooltipContent
              date={point.date}
              rows={[
                { label: "Installs", value: point.value.toLocaleString("en-US") },
                {
                  label: "vs previous day",
                  value: diff === null ? "—" : `${diff >= 0 ? "+" : ""}${diff.toLocaleString("en-US")}`,
                  tone: diff === null ? "neutral" : diff >= 0 ? "positive" : "negative",
                },
              ]}
            />
          );
        }}
      />
    </ChartCard>
  );
}
