import {
  BadgeCheckIcon,
  BadgeDollarSignIcon,
  BoxIcon,
  CreditCardIcon,
  UsersIcon,
} from "../../components/icons";
import { abbreviateNumber, formatCurrency } from "../../lib/utils";
import { MetricCard, MetricCardSkeleton } from "./MetricCard";
import type { StatsKpis } from "./stats-data";

interface MetricsGridProps {
  kpis: StatsKpis | null;
  loading: boolean;
  onSelectMetric: (metric: "revenue" | "arppu" | "dau" | "installs" | "otaSuccess") => void;
}

export function MetricsGrid({ kpis, loading, onSelectMetric }: MetricsGridProps) {
  if (loading || !kpis) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <MetricCard
        label="Revenue"
        value={formatCurrency(kpis.revenue.value)}
        icon={<BadgeDollarSignIcon aria-hidden className="h-4 w-4" />}
        trendPct={kpis.revenue.trendPct}
        direction={kpis.revenue.direction}
        onClick={() => onSelectMetric("revenue")}
      />
      <MetricCard
        label="ARPPU"
        value={formatCurrency(kpis.arppu.value)}
        icon={<CreditCardIcon aria-hidden className="h-4 w-4" />}
        trendPct={kpis.arppu.trendPct}
        direction={kpis.arppu.direction}
        onClick={() => onSelectMetric("arppu")}
      />
      <MetricCard
        label="DAU"
        value={abbreviateNumber(Math.round(kpis.dau.value))}
        fullValue={Math.round(kpis.dau.value).toLocaleString("en-US")}
        icon={<UsersIcon aria-hidden className="h-4 w-4" />}
        trendPct={kpis.dau.trendPct}
        direction={kpis.dau.direction}
        onClick={() => onSelectMetric("dau")}
      />
      <MetricCard
        label="Installs"
        value={abbreviateNumber(kpis.installs.value)}
        fullValue={kpis.installs.value.toLocaleString("en-US")}
        icon={<BoxIcon aria-hidden className="h-4 w-4" />}
        trendPct={kpis.installs.trendPct}
        direction={kpis.installs.direction}
        onClick={() => onSelectMetric("installs")}
      />
      <MetricCard
        label="OTA Success"
        value={`${kpis.otaSuccess.value.toFixed(1)}%`}
        icon={<BadgeCheckIcon aria-hidden className="h-4 w-4" />}
        trendPct={kpis.otaSuccess.trendPct}
        direction={kpis.otaSuccess.direction}
        onClick={() => onSelectMetric("otaSuccess")}
      />
    </div>
  );
}
