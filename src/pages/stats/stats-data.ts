import { seededRandom } from "../../lib/utils";
import { MOCK_BUILDS } from "../builds/builds-data";

export interface DailyMetrics {
  date: string; // YYYY-MM-DD
  installs: number;
  revenue: number;
  arppu: number;
  dau: number;
  otaSuccess: number;
}

export const DATE_RANGES = [
  { value: "today", label: "Today", days: 1 },
  { value: "7d", label: "Last 7 Days", days: 7 },
  { value: "30d", label: "Last 30 Days", days: 30 },
  { value: "90d", label: "Last 90 Days", days: 90 },
  { value: "1y", label: "Last Year", days: 365 },
  { value: "custom", label: "Custom", days: 0 },
] as const;

export type DateRangeValue = (typeof DATE_RANGES)[number]["value"];

function dayIndexFromEpoch(date: Date): number {
  return Math.floor(date.getTime() / 86400000);
}

function toIsoDate(dayIdx: number): string {
  return new Date(dayIdx * 86400000).toISOString().slice(0, 10);
}

/** Deterministic per-day metrics: seasonal noise + slow trend, stable across reloads. */
function metricsForDay(dayIdx: number): DailyMetrics {
  const rng = seededRandom(dayIdx);
  const noise = () => rng() - 0.5;
  const weekday = new Date(dayIdx * 86400000).getUTCDay();
  const weekendDip = weekday === 0 || weekday === 6 ? 0.82 : 1;
  const trend = 1 + ((dayIdx % 400) / 400) * 0.35;

  const installs = Math.max(
    200,
    Math.round(1800 * weekendDip * trend + Math.sin(dayIdx / 9) * 140 + noise() * 220),
  );
  const revenuePerInstall = 6.5 + Math.sin(dayIdx / 15) * 0.8 + noise() * 0.6;
  const revenue = Math.max(500, Math.round(installs * revenuePerInstall * (0.9 + rng() * 0.2)));
  const arppu = Math.max(2, Number((7.5 + Math.sin(dayIdx / 20) * 0.9 + noise() * 0.5).toFixed(2)));
  const dau = Math.max(
    5000,
    Math.round(180000 * trend + Math.sin(dayIdx / 11) * 6000 + noise() * 4000),
  );
  const otaSuccess = Math.min(99.9, Math.max(90, 97.5 + Math.sin(dayIdx / 13) * 1.5 + noise() * 1.2));

  return { date: toIsoDate(dayIdx), installs, revenue, arppu, dau, otaSuccess };
}

/** `days` days ending `offsetDays` before today (offsetDays=0 -> ends today). */
export function generateSeries(days: number, offsetDays = 0, now: Date = new Date()): DailyMetrics[] {
  const endIdx = dayIndexFromEpoch(now) - offsetDays;
  return Array.from({ length: days }, (_, i) => metricsForDay(endIdx - (days - 1 - i)));
}

export interface Kpi {
  value: number;
  trendPct: number;
  direction: "positive" | "negative" | "neutral";
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function average(values: number[]): number {
  return values.length ? sum(values) / values.length : 0;
}

function trendOf(current: number, previous: number): Pick<Kpi, "trendPct" | "direction"> {
  if (previous === 0) return { trendPct: 0, direction: "neutral" };
  const pct = ((current - previous) / previous) * 100;
  const direction = Math.abs(pct) < 0.05 ? "neutral" : pct > 0 ? "positive" : "negative";
  return { trendPct: pct, direction };
}

export interface StatsKpis {
  revenue: Kpi;
  arppu: Kpi;
  dau: Kpi;
  installs: Kpi;
  otaSuccess: Kpi;
}

export function computeKpis(current: DailyMetrics[], previous: DailyMetrics[]): StatsKpis {
  const revenue = sum(current.map((d) => d.revenue));
  const prevRevenue = sum(previous.map((d) => d.revenue));
  const installs = sum(current.map((d) => d.installs));
  const prevInstalls = sum(previous.map((d) => d.installs));
  const arppu = average(current.map((d) => d.arppu));
  const prevArppu = average(previous.map((d) => d.arppu));
  const dau = average(current.map((d) => d.dau));
  const prevDau = average(previous.map((d) => d.dau));
  const otaSuccess = average(current.map((d) => d.otaSuccess));
  const prevOtaSuccess = average(previous.map((d) => d.otaSuccess));

  return {
    revenue: { value: revenue, ...trendOf(revenue, prevRevenue) },
    arppu: { value: arppu, ...trendOf(arppu, prevArppu) },
    dau: { value: dau, ...trendOf(dau, prevDau) },
    installs: { value: installs, ...trendOf(installs, prevInstalls) },
    otaSuccess: { value: otaSuccess, ...trendOf(otaSuccess, prevOtaSuccess) },
  };
}

/** Scales an aggregate series down to a single version's slice (Version Breakdown tab). */
export function scaleSeriesForVersion(series: DailyMetrics[], versionCode: string): DailyMetrics[] {
  const rng = seededRandom(versionCode.length * 977 + versionCode.charCodeAt(1));
  const share = 0.12 + rng() * 0.2;
  return series.map((d) => ({
    ...d,
    installs: Math.max(1, Math.round(d.installs * share)),
    revenue: Math.max(1, Math.round(d.revenue * share)),
    dau: Math.max(1, Math.round(d.dau * share)),
  }));
}

export interface VersionAdoptionRow {
  buildId: string;
  versionCode: string;
  versionName: string;
  devices: number;
  adoption: number;
}

/** Version Adoption table rows, derived from the same builds Devices/Installs already tracked. */
export function getVersionAdoption(): VersionAdoptionRow[] {
  const withDevices = MOCK_BUILDS.filter((b) => b.installs > 0);
  const totalDevices = withDevices.reduce((sum, b) => sum + b.installs, 0) || 1;
  return withDevices.map((b) => ({
    buildId: b.buildId,
    versionCode: b.versionCode,
    versionName: b.versionName,
    devices: b.installs,
    adoption: (b.installs / totalDevices) * 100,
  }));
}
