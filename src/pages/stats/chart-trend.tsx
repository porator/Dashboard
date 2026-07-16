import { TrendDownIcon, TrendUpIcon } from "../../components/icons";
import { cn } from "../../lib/utils";

export interface SeriesTrend {
  pct: number;
  direction: "positive" | "negative" | "neutral";
}

/** Second-half vs first-half average, computed from whatever series is currently displayed. */
export function seriesTrend(values: number[]): SeriesTrend {
  if (values.length < 2) return { pct: 0, direction: "neutral" };
  const mid = Math.max(1, Math.floor(values.length / 2));
  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const a = avg(values.slice(0, mid));
  const b = avg(values.slice(mid));
  if (a === 0) return { pct: 0, direction: "neutral" };
  const pct = ((b - a) / a) * 100;
  return { pct, direction: Math.abs(pct) < 0.5 ? "neutral" : pct > 0 ? "positive" : "negative" };
}

/** e.g. "Jun 8, 2026 – Jul 7, 2026" from a series' ISO dates. */
export function formatDateRange(dates: string[]): string {
  if (dates.length === 0) return "";
  const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  return dates.length === 1 ? fmt(dates[0]) : `${fmt(dates[0])} – ${fmt(dates[dates.length - 1])}`;
}

/** shadcn "Chart / Area Chart" card footer: "Trending up by X% ↗" + the period's date range. */
export function ChartTrendFooter({ trend, dateRangeLabel }: { trend: SeriesTrend; dateRangeLabel: string }) {
  if (trend.direction === "neutral") return null;
  const TrendIcon = trend.direction === "negative" ? TrendDownIcon : TrendUpIcon;
  return (
    <>
      <p className="flex items-center gap-2 text-sm leading-none font-medium text-foreground">
        Trending {trend.direction === "positive" ? "up" : "down"} by {Math.abs(trend.pct).toFixed(1)}%
        <TrendIcon
          aria-hidden
          className={cn("h-4 w-4", trend.direction === "positive" ? "text-success" : "text-destructive")}
        />
      </p>
      <p className="text-sm leading-none text-muted-foreground">{dateRangeLabel}</p>
    </>
  );
}
