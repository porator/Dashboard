import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChartColumnIcon } from "../../components/icons";
import { Divider } from "../../components/ui/divider";
import { EmptyState } from "../../components/ui/empty-state";
import { AnalyticsTabs, type AnalyticsView } from "./AnalyticsTabs";
import { ARPPUChart } from "./ARPPUChart";
import { InstallsChart } from "./InstallsChart";
import { MetricsGrid } from "./MetricsGrid";
import { RevenueChart } from "./RevenueChart";
import { StatsHeader } from "./StatsHeader";
import {
  DATE_RANGES,
  computeKpis,
  generateSeries,
  getVersionAdoption,
  scaleSeriesForVersion,
  type DateRangeValue,
} from "./stats-data";
import { VersionAdoptionTable, type AdoptionSortKey } from "./VersionAdoptionTable";

const DEFAULT_RANGE: DateRangeValue = "30d";
const DEFAULT_VIEW: AnalyticsView = "project";
const DEFAULT_SORT: { key: AdoptionSortKey; dir: 1 | -1 } = { key: "devices", dir: -1 };

const CHART_ANCHOR: Record<string, string> = {
  revenue: "chart-revenue",
  installs: "chart-installs",
  arppu: "chart-arppu",
};

export function StatsPage() {
  const [params, setParams] = useSearchParams();
  const versionRows = useMemo(() => getVersionAdoption(), []);

  const range = (params.get("range") as DateRangeValue) ?? DEFAULT_RANGE;
  const view = (params.get("view") as AnalyticsView) ?? DEFAULT_VIEW;
  const sortKey = (params.get("sortKey") as AdoptionSortKey) ?? DEFAULT_SORT.key;
  const sortDir: 1 | -1 = params.get("sortDir") === "1" ? 1 : -1;
  const selectedVersion = params.get("version") || versionRows[0]?.buildId || "";

  const [loading, setLoading] = useState(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const rangeMeta = DATE_RANGES.find((r) => r.value === range) ?? DATE_RANGES[2];
  const isCustom = range === "custom";

  // Mock fetch; replace with the analytics API call for the selected range.
  useEffect(() => {
    setLoading(true);
    setHoveredIndex(null);
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, [range, view, selectedVersion]);

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  const currentSeries = useMemo(
    () => (isCustom ? [] : generateSeries(rangeMeta.days, 0)),
    [rangeMeta, isCustom],
  );
  const previousSeries = useMemo(
    () => (isCustom ? [] : generateSeries(rangeMeta.days, rangeMeta.days)),
    [rangeMeta, isCustom],
  );
  const kpis = useMemo(
    () => (currentSeries.length ? computeKpis(currentSeries, previousSeries) : null),
    [currentSeries, previousSeries],
  );

  const selectedVersionRow = versionRows.find((v) => v.buildId === selectedVersion);
  const chartSeries = useMemo(() => {
    if (view === "version" && selectedVersionRow) {
      return scaleSeriesForVersion(currentSeries, selectedVersionRow.versionCode);
    }
    return currentSeries;
  }, [view, selectedVersionRow, currentSeries]);

  function scrollToMetric(metric: string) {
    const id = CHART_ANCHOR[metric] ?? "version-adoption";
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6">
      <StatsHeader
        range={range}
        onRangeChange={(v) => updateParam("range", v === DEFAULT_RANGE ? null : v)}
      />
      <Divider className="mt-5 mb-6" />

      {isCustom ? (
        <EmptyState
          icon={<ChartColumnIcon aria-hidden className="h-5 w-5" />}
          title="No analytics available"
          description="Try changing the selected date range."
        />
      ) : (
        <div className="flex flex-col gap-6">
          <MetricsGrid kpis={kpis} loading={loading} onSelectMetric={scrollToMetric} />

          <AnalyticsTabs
            view={view}
            onViewChange={(v) => updateParam("view", v === DEFAULT_VIEW ? null : v)}
            versions={versionRows}
            selectedVersion={selectedVersion}
            onVersionChange={(id) => updateParam("version", id)}
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <InstallsChart
                data={chartSeries}
                loading={loading}
                activeIndex={hoveredIndex}
                onActiveIndexChange={setHoveredIndex}
              />
              <RevenueChart
                data={chartSeries}
                loading={loading}
                activeIndex={hoveredIndex}
                onActiveIndexChange={setHoveredIndex}
              />
              <ARPPUChart
                data={chartSeries}
                loading={loading}
                activeIndex={hoveredIndex}
                onActiveIndexChange={setHoveredIndex}
              />
            </div>
          </AnalyticsTabs>

          <div id="version-adoption">
            <VersionAdoptionTable
              rows={versionRows}
              loading={loading}
              sort={{ key: sortKey, dir: sortDir }}
              onSortChange={(s) => {
                const next = new URLSearchParams(params);
                next.set("sortKey", s.key);
                next.set("sortDir", String(s.dir));
                setParams(next, { replace: true });
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
