import type { ReactNode } from "react";
import { MinusIcon, TrendDownIcon, TrendUpIcon } from "../../components/icons";
import { cn } from "../../lib/utils";
import { Skeleton } from "../../components/ui/skeleton";
import { Tooltip } from "../../components/ui/tooltip";

interface MetricCardProps {
  label: string;
  value: string;
  fullValue?: string;
  icon: ReactNode;
  trendPct: number;
  direction: "positive" | "negative" | "neutral";
  onClick?: () => void;
}

const DIRECTION_STYLES = {
  positive: { text: "text-success", Icon: TrendUpIcon },
  negative: { text: "text-destructive", Icon: TrendDownIcon },
  neutral: { text: "text-muted-foreground", Icon: MinusIcon },
} as const;

/** KPI card: label + icon row, large metric, trend vs previous period. Clickable for drill-down. */
export function MetricCard({ label, value, fullValue, icon, trendPct, direction, onClick }: MetricCardProps) {
  const { text, Icon } = DIRECTION_STYLES[direction];
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-full flex-col gap-4 rounded-xl border border-border-token bg-background p-6 text-left shadow-sm transition-shadow duration-150 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm leading-5 font-medium text-muted-foreground">{label}</span>
        <span className="text-muted-foreground" aria-hidden>
          {icon}
        </span>
      </div>
      {fullValue ? (
        <Tooltip content={fullValue}>
          <p className="text-2xl leading-8 font-semibold text-foreground">{value}</p>
        </Tooltip>
      ) : (
        <p className="text-2xl leading-8 font-semibold text-foreground">{value}</p>
      )}
      <p className={cn("flex items-center gap-1.5 text-sm leading-5", text)}>
        <Icon aria-hidden className="h-3.5 w-3.5" />
        <span className="font-medium">
          {direction !== "neutral" && (trendPct > 0 ? "+" : "")}
          {trendPct.toFixed(1)}%
        </span>
        <span className="text-muted-foreground">vs previous period</span>
      </p>
    </button>
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-border-token bg-background p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-4 w-32" />
    </div>
  );
}
