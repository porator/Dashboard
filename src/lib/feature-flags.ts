import { useMemo } from "react";

/*
 * Per-publisher feature flags. In production these resolve against the flag
 * service keyed by publisherId; here they resolve from an override (URL query
 * or localStorage) falling back to a default, so both branches are demoable.
 *
 * Override for a session:  ?credentials_v2=off   (or `on`)
 * Persist an override:     localStorage.setItem("ff:credentials_v2", "off")
 */

export type FeatureFlag = "credentials_v2";

const DEFAULTS: Record<FeatureFlag, boolean> = {
  credentials_v2: true,
};

function parse(value: string | null): boolean | null {
  if (value === "on" || value === "true") return true;
  if (value === "off" || value === "false") return false;
  return null;
}

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  if (typeof window !== "undefined") {
    const fromQuery = parse(new URLSearchParams(window.location.search).get(flag));
    if (fromQuery !== null) return fromQuery;
    const fromStorage = parse(window.localStorage.getItem(`ff:${flag}`));
    if (fromStorage !== null) return fromStorage;
  }
  return DEFAULTS[flag];
}

/** Reads the flag once per mount (overrides only change on reload/navigation). */
export function useFeatureFlag(flag: FeatureFlag): boolean {
  return useMemo(() => isFeatureEnabled(flag), [flag]);
}
