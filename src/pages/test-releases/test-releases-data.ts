export const RELEASE_STATUSES = ["Ready for Testing", "Active Testing", "Deactivated"] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

/** Status badge tones aligned with mock TR_STATUS badges. */
export const RELEASE_STATUS_TONES: Record<ReleaseStatus, string> = {
  "Ready for Testing": "bg-blue-500/20 text-blue-500",
  "Active Testing": "bg-indigo-500/20 text-indigo-600",
  Deactivated: "bg-zinc-500/20 text-zinc-500",
};

/** Matches backend `TestReleaseEventStatus` (snake_case values). */
export const TestReleaseEventStatus = {
  PERMISSION_REQUESTED: "permission_requested",
  PERMISSION_GRANTED: "permission_granted",
  PERMISSION_DENIED: "permission_denied",
  DOWNLOAD_STARTED: "download_started",
  DOWNLOAD_COMPLETED: "download_completed",
  DOWNLOAD_FAILED: "download_failed",
  INSTALLATION_STARTED: "installation_started",
  INSTALLATION_COMPLETED: "installation_completed",
  INSTALLATION_FAILED: "installation_failed",
} as const;

export type TestReleaseEventStatus =
  (typeof TestReleaseEventStatus)[keyof typeof TestReleaseEventStatus];

const TEST_RELEASE_EVENT_STATUS_LABELS: Record<TestReleaseEventStatus, string> = {
  [TestReleaseEventStatus.PERMISSION_REQUESTED]: "Permission Requested",
  [TestReleaseEventStatus.PERMISSION_GRANTED]: "Permission Granted",
  [TestReleaseEventStatus.PERMISSION_DENIED]: "Permission Denied",
  [TestReleaseEventStatus.DOWNLOAD_STARTED]: "Download Started",
  [TestReleaseEventStatus.DOWNLOAD_COMPLETED]: "Download Completed",
  [TestReleaseEventStatus.DOWNLOAD_FAILED]: "Download Failed",
  [TestReleaseEventStatus.INSTALLATION_STARTED]: "Installation Started",
  [TestReleaseEventStatus.INSTALLATION_COMPLETED]: "Installation Completed",
  [TestReleaseEventStatus.INSTALLATION_FAILED]: "Installation Failed",
};

/** Legacy initial status when a tester is assigned before any device event. */
export const LEGACY_UPDATE_PENDING_STATUS = "Update Pending" as const;

export const TESTER_ASSIGNMENT_STATUSES = [
  ...Object.values(TEST_RELEASE_EVENT_STATUS_LABELS),
  LEGACY_UPDATE_PENDING_STATUS,
] as const;
export type TesterAssignmentStatus = (typeof TESTER_ASSIGNMENT_STATUSES)[number];

export function testReleaseEventStatusLabel(status: TestReleaseEventStatus): string {
  return TEST_RELEASE_EVENT_STATUS_LABELS[status];
}

/** Semantic chip tone per tester event status on the release detail screen. */
export const TESTER_ASSIGNMENT_STATUS_TONES: Record<TesterAssignmentStatus, string> = {
  "Permission Requested": "bg-amber-500/20 text-amber-600",
  "Permission Granted": "bg-blue-500/20 text-blue-600",
  "Permission Denied": "bg-red-500/20 text-red-600",
  "Download Started": "bg-indigo-500/20 text-indigo-600",
  "Download Completed": "bg-indigo-500/20 text-indigo-600",
  "Download Failed": "bg-red-500/20 text-red-600",
  "Installation Started": "bg-indigo-500/20 text-indigo-600",
  "Installation Completed": "bg-green-500/20 text-green-600",
  "Installation Failed": "bg-red-500/20 text-red-600",
  [LEGACY_UPDATE_PENDING_STATUS]: "bg-amber-500/20 text-amber-600",
};

export function isTesterInstalled(status: TesterAssignmentStatus): boolean {
  return status === testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED);
}

export interface TestReleaseTester {
  playerId: string;
  status: TesterAssignmentStatus;
  /** YYYY-MM-DD HH:mm */
  statusUpdated: string;
}

export interface TestRelease {
  id: string;
  name: string;
  versionCode: number;
  versionName: string;
  status: ReleaseStatus;
  /** YYYY-MM-DD HH:mm */
  createdAt: string;
  testerCount: number;
  testers: TestReleaseTester[];
}

export function versionCodeOf(release: Pick<TestRelease, "versionCode">): number {
  return release.versionCode;
}
