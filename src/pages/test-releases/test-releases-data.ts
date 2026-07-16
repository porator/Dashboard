export const RELEASE_STATUSES = ["Active", "Scheduled", "Paused", "Completed"] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

/** Status Badge tones (same Chip pattern as Builds/Testers). */
export const RELEASE_STATUS_TONES: Record<ReleaseStatus, string> = {
  Active: "bg-green-500/20 text-green-600",
  Scheduled: "bg-blue-500/20 text-blue-500",
  Paused: "bg-amber-500/20 text-amber-600",
  Completed: "bg-zinc-500/20 text-zinc-500",
};

export const DISTRIBUTIONS = [
  "Internal",
  "QA",
  "Beta",
  "Selected Testers",
  "All Testers",
] as const;
export type Distribution = (typeof DISTRIBUTIONS)[number];

export type UpdateType = "Suggested" | "Forced";

export interface TestRelease {
  id: string;
  name: string;
  version: string;
  build: string;
  distribution: Distribution;
  updateType: UpdateType;
  status: ReleaseStatus;
  /** DD/MM/YYYY */
  created: string;
}

/* Mock data; swap for the API result. */
export const MOCK_TEST_RELEASES: TestRelease[] = [
  { id: "rel_01", name: "3.4.2 — QA Release", version: "3.4.2", build: "#142", distribution: "QA", updateType: "Suggested", status: "Active", created: "22/06/2026" },
  { id: "rel_02", name: "3.4.2 — Beta Rollout", version: "3.4.2", build: "#142", distribution: "Beta", updateType: "Suggested", status: "Scheduled", created: "18/06/2026" },
  { id: "rel_03", name: "3.4.1 — Beta Test", version: "3.4.1", build: "#141", distribution: "Beta", updateType: "Forced", status: "Paused", created: "09/06/2026" },
  { id: "rel_04", name: "3.4.1 — Selected Cohort", version: "3.4.1", build: "#141", distribution: "Selected Testers", updateType: "Suggested", status: "Active", created: "02/06/2026" },
  { id: "rel_05", name: "3.4.0 — All Testers Wave", version: "3.4.0", build: "#140", distribution: "All Testers", updateType: "Suggested", status: "Completed", created: "24/05/2026" },
  { id: "rel_06", name: "3.4.0 — QA Regression", version: "3.4.0", build: "#140", distribution: "QA", updateType: "Forced", status: "Completed", created: "17/05/2026" },
  { id: "rel_07", name: "3.3.9 — Internal Smoke Test", version: "3.3.9", build: "#139", distribution: "Internal", updateType: "Suggested", status: "Completed", created: "08/05/2026" },
  { id: "rel_08", name: "3.3.9 — Beta Hotfix", version: "3.3.9", build: "#139", distribution: "Beta", updateType: "Forced", status: "Completed", created: "01/05/2026" },
  { id: "rel_09", name: "3.3.8 — QA Release", version: "3.3.8", build: "#138", distribution: "QA", updateType: "Suggested", status: "Completed", created: "20/04/2026" },
  { id: "rel_10", name: "3.3.8 — Internal Preview", version: "3.3.8", build: "#138", distribution: "Internal", updateType: "Suggested", status: "Completed", created: "12/04/2026" },
  { id: "rel_11", name: "3.3.7 — Selected Testers Pilot", version: "3.3.7", build: "#137", distribution: "Selected Testers", updateType: "Suggested", status: "Completed", created: "30/03/2026" },
  { id: "rel_12", name: "3.3.7 — Beta Test", version: "3.3.7", build: "#137", distribution: "Beta", updateType: "Suggested", status: "Completed", created: "22/03/2026" },
  { id: "rel_13", name: "3.3.6 — QA Release", version: "3.3.6", build: "#136", distribution: "QA", updateType: "Forced", status: "Completed", created: "10/03/2026" },
  { id: "rel_14", name: "3.3.6 — Internal Smoke Test", version: "3.3.6", build: "#136", distribution: "Internal", updateType: "Suggested", status: "Completed", created: "02/03/2026" },
  { id: "rel_15", name: "3.3.5 — All Testers Wave", version: "3.3.5", build: "#135", distribution: "All Testers", updateType: "Suggested", status: "Completed", created: "18/02/2026" },
  { id: "rel_16", name: "3.3.5 — Beta Test", version: "3.3.5", build: "#135", distribution: "Beta", updateType: "Suggested", status: "Completed", created: "09/02/2026" },
  { id: "rel_17", name: "3.3.4 — QA Regression", version: "3.3.4", build: "#134", distribution: "QA", updateType: "Forced", status: "Completed", created: "28/01/2026" },
  { id: "rel_18", name: "3.3.4 — Internal Preview", version: "3.3.4", build: "#134", distribution: "Internal", updateType: "Suggested", status: "Completed", created: "19/01/2026" },
  { id: "rel_19", name: "3.3.3 — Selected Cohort", version: "3.3.3", build: "#133", distribution: "Selected Testers", updateType: "Suggested", status: "Completed", created: "05/01/2026" },
  { id: "rel_20", name: "3.3.3 — Beta Hotfix", version: "3.3.3", build: "#133", distribution: "Beta", updateType: "Forced", status: "Completed", created: "27/12/2025" },
  { id: "rel_21", name: "3.3.2 — QA Release", version: "3.3.2", build: "#132", distribution: "QA", updateType: "Suggested", status: "Completed", created: "15/12/2025" },
  { id: "rel_22", name: "3.3.2 — Internal Smoke Test", version: "3.3.2", build: "#132", distribution: "Internal", updateType: "Suggested", status: "Completed", created: "07/12/2025" },
  { id: "rel_23", name: "3.3.1 — Beta Test", version: "3.3.1", build: "#131", distribution: "Beta", updateType: "Suggested", status: "Completed", created: "24/11/2025" },
];

/** DD/MM/YYYY → sortable number. */
export function createdSortValue(created: string): number {
  const [d, m, y] = created.split("/").map(Number);
  return y * 10000 + m * 100 + d;
}
