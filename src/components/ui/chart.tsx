import { memo, useCallback, useId, useMemo, useRef } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface ChartPoint {
  date: string;
  value: number;
}

const VIEW_W = 600;
const PAD_Y = 12;

/** Catmull-Rom -> cubic Bezier smoothing for the "smooth interpolation" ARPPU line. */
function smoothPath(points: Array<[number, number]>): string {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function straightPath(points: Array<[number, number]>): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x},${y}`).join(" ");
}

interface GeometryProps {
  data: ChartPoint[];
  color: string;
  variant: "area" | "line";
  smooth?: boolean;
  height: number;
  gradientId: string;
  showGrid?: boolean;
}

/** Design-system "Charts / Grid": evenly spaced horizontal gridlines, no axis values. */
const GRID_ROWS = 5;

/** Pure geometry: memoized so hovering never recomputes the path. */
const ChartGeometry = memo(function ChartGeometry({
  data,
  color,
  variant,
  smooth,
  height,
  gradientId,
  showGrid,
}: GeometryProps) {
  const points = useMemo(() => {
    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const xStep = data.length > 1 ? VIEW_W / (data.length - 1) : 0;
    return data.map((d, i): [number, number] => {
      const x = i * xStep;
      const y = height - PAD_Y - ((d.value - min) / range) * (height - PAD_Y * 2);
      return [x, y];
    });
  }, [data, height]);

  const linePath = smooth ? smoothPath(points) : straightPath(points);
  const areaPath =
    variant === "area" && points.length > 0
      ? `${linePath} L ${points[points.length - 1][0]},${height} L ${points[0][0]},${height} Z`
      : "";

  return (
    <>
      {showGrid &&
        Array.from({ length: GRID_ROWS }, (_, i) => {
          const y = PAD_Y + (i / (GRID_ROWS - 1)) * (height - PAD_Y * 2);
          return (
            <line
              key={i}
              x1={0}
              x2={VIEW_W}
              y1={y}
              y2={y}
              stroke="currentColor"
              className="text-border-token"
              strokeWidth={1}
            />
          );
        })}
      {variant === "area" && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
        </>
      )}
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="motion-safe:[stroke-dasharray:2000] motion-safe:[stroke-dashoffset:2000] motion-safe:animate-[chart-draw_700ms_ease-out_forwards]"
      />
    </>
  );
});

interface TimeSeriesChartProps {
  data: ChartPoint[];
  color: string;
  variant: "area" | "line";
  smooth?: boolean;
  height?: number;
  ariaLabel: string;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
  renderTooltip: (point: ChartPoint, index: number) => ReactNode;
  /** Design-system "Charts / Grid": horizontal gridlines behind the series. */
  showGrid?: boolean;
  /** Design-system "X Axis": evenly spaced labels below the chart (e.g. tick dates). */
  xAxisLabels?: string[];
}

/**
 * Shared chart primitive backing Installs/Revenue/ARPPU. No chart library —
 * plain SVG so the app stays dependency-free like the rest of the design
 * system's hand-rolled controls (Select, MultiSelect, FilterSelect).
 */
export function TimeSeriesChart({
  data,
  color,
  variant,
  smooth,
  height = 220,
  ariaLabel,
  activeIndex,
  onActiveIndexChange,
  renderTooltip,
  showGrid,
  xAxisLabels,
}: TimeSeriesChartProps) {
  const gradientId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const xStep = data.length > 1 ? VIEW_W / (data.length - 1) : 0;

  const indexFromClientX = useCallback(
    (clientX: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const svgX = ((clientX - rect.left) / rect.width) * VIEW_W;
      return Math.min(data.length - 1, Math.max(0, Math.round(svgX / (xStep || 1))));
    },
    [data.length, xStep],
  );

  function onMouseMove(e: MouseEvent<SVGSVGElement>) {
    const index = indexFromClientX(e.clientX);
    if (index !== null && index !== activeIndex) onActiveIndexChange(index);
  }

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    const current = activeIndex ?? 0;
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        onActiveIndexChange(Math.min(data.length - 1, current + 1));
        break;
      case "ArrowLeft":
        e.preventDefault();
        onActiveIndexChange(Math.max(0, current - 1));
        break;
      case "Home":
        e.preventDefault();
        onActiveIndexChange(0);
        break;
      case "End":
        e.preventDefault();
        onActiveIndexChange(data.length - 1);
        break;
      case "Escape":
        onActiveIndexChange(null);
        break;
    }
  }

  const active = activeIndex !== null ? data[activeIndex] : null;
  const activeX = activeIndex !== null ? activeIndex * xStep : null;
  const activeY = useMemo(() => {
    if (activeIndex === null) return null;
    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    return height - PAD_Y - ((data[activeIndex].value - min) / range) * (height - PAD_Y * 2);
  }, [activeIndex, data, height]);

  const tooltipLeftPct = activeX !== null ? Math.min(92, Math.max(8, (activeX / VIEW_W) * 100)) : null;
  // Unclamped (unlike the tooltip, which shifts inward to stay in view): the
  // dot must sit exactly on the point, not nudged toward center.
  const dotLeftPct = activeX !== null ? (activeX / VIEW_W) * 100 : null;

  return (
    <div className="relative motion-safe:animate-[chart-fade-in_400ms_ease-out]">
      <svg
        ref={svgRef}
        role="group"
        aria-label={
          active
            ? `${ariaLabel}. Focused point: ${active.date}, value ${active.value}.`
            : `${ariaLabel}. Use arrow keys to inspect data points.`
        }
        tabIndex={0}
        width="100%"
        height={height}
        viewBox={`0 0 ${VIEW_W} ${height}`}
        preserveAspectRatio="none"
        onMouseMove={onMouseMove}
        onMouseLeave={() => onActiveIndexChange(null)}
        onKeyDown={onKeyDown}
        className="cursor-crosshair overflow-visible focus-visible:outline-none"
      >
        <ChartGeometry
          data={data}
          color={color}
          variant={variant}
          smooth={smooth}
          height={height}
          gradientId={gradientId}
          showGrid={showGrid}
        />
        {activeX !== null && (
          <line
            aria-hidden
            x1={activeX}
            x2={activeX}
            y1={PAD_Y}
            y2={height - PAD_Y}
            stroke="currentColor"
            className="text-border-token"
            strokeWidth={1}
          />
        )}
      </svg>

      {/* Rendered as HTML, not SVG: the chart stretches non-uniformly to fill
          its container (preserveAspectRatio="none"), which would otherwise
          squash an SVG <circle> into an ellipse. */}
      {activeY !== null && dotLeftPct !== null && (
        <span
          aria-hidden
          className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${dotLeftPct}%`, top: activeY, backgroundColor: color }}
        />
      )}

      {active && activeIndex !== null && tooltipLeftPct !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-border-token bg-background px-3 py-2 text-xs shadow-lg"
          style={{ left: `${tooltipLeftPct}%` }}
        >
          {renderTooltip(active, activeIndex)}
        </div>
      )}
      {xAxisLabels && xAxisLabels.length > 0 && (
        <div aria-hidden className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          {xAxisLabels.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
      )}
      {/* Screen-reader-only live announcement of the focused point. */}
      <span className="sr-only" aria-live="polite">
        {active ? `${active.date}: ${active.value}` : ""}
      </span>
    </div>
  );
}

/** Picks ~5 evenly spaced points and formats their dates for the X axis row. */
export function pickAxisTickLabels(data: ChartPoint[], tickCount = 5): string[] {
  if (data.length === 0) return [];
  const count = Math.min(tickCount, data.length);
  const indices = Array.from(new Set(
    Array.from({ length: count }, (_, i) => Math.round((i / (count - 1 || 1)) * (data.length - 1))),
  ));
  return indices.map((i) => {
    const d = new Date(`${data[i].date}T00:00:00Z`);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  });
}

/** Consistent "Popover/Card"-style tooltip body: date heading + label/value rows. */
export function ChartTooltipContent({
  date,
  rows,
}: {
  date: string;
  rows: Array<{ label: string; value: string; tone?: "positive" | "negative" | "neutral" }>;
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="font-medium text-foreground">{date}</p>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{row.label}</span>
          <span
            className={cn(
              "font-medium",
              row.tone === "positive" && "text-success",
              row.tone === "negative" && "text-destructive",
              (!row.tone || row.tone === "neutral") && "text-foreground",
            )}
          >
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
