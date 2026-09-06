export const BUILD_STATUSES = [
  "Pending Review",
  "Review Failed",
  "Ready for Testing",
  "Testing Active",
  "Selective Release",
  "Full Release",
  "Replaced",
  "Deactivated",
] as const;

export type BuildStatus = (typeof BUILD_STATUSES)[number];

/** Semantic chip tone per status (Chip: color-500 text on 20%-opacity bg). */
export const STATUS_TONES: Record<BuildStatus, string> = {
  "Pending Review": "bg-amber-500/20 text-amber-600",
  "Review Failed": "bg-red-500/20 text-red-500",
  "Ready for Testing": "bg-blue-500/20 text-blue-500",
  "Testing Active": "bg-cyan-500/20 text-cyan-600",
  "Selective Release": "bg-violet-500/20 text-violet-500",
  "Full Release": "bg-green-500/20 text-green-600",
  Replaced: "bg-orange-500/20 text-orange-600",
  Deactivated: "bg-zinc-500/20 text-zinc-500",
};

export interface BuildError {
  message: string;
  code?: string | number;
  name?: string;
}

export function hasBuildErrorDetails(error?: BuildError): boolean {
  if (!error) return false;
  return Boolean(error.message?.trim() || error.name?.trim() || error.code != null);
}

export function isFailedBuildStatus(build: Pick<Build, "status" | "apiStatus">): boolean {
  if (build.status === "Review Failed") return true;
  const api = (build.apiStatus ?? "").toLowerCase();
  return api.includes("failed") || api.includes("error");
}

export function shouldShowBuildErrorInfo(build: Pick<Build, "status" | "apiStatus">): boolean {
  return isFailedBuildStatus(build);
}

export function getBuildErrorMessage(error?: BuildError): string {
  if (hasBuildErrorDetails(error)) return error!.message;
  return "No additional error details were returned for this build.";
}

export interface Build {
  buildId: string;
  versionCode: string;
  versionName: string;
  status: BuildStatus;
  dateCreated: string;
  installs: number;
  /** Raw API status — required for deactivate requests. */
  apiStatus?: string;
  /** Present when status is "Review Failed"; surfaced via the row's info action. */
  error?: BuildError;
  /** Package name from API — used for upload validation. */
  applicationId?: string;
  /** Numeric version code before UI formatting (e.g. 148). */
  versionCodeRaw?: number;
}

export interface BuildFileInfo {
  sizeBytes: number;
  installationSizeBytes: number;
  totalSizeBytes: number;
  sha256: string;
}

export interface BuildAppMetadata {
  applicationName?: string;
  minSdkVersion?: number;
  targetSdkVersion?: number;
  buildVariant?: string;
  nativeCodeAbis: string[];
}

export interface BuildSigningInfo {
  dn?: string;
  sha256?: string;
  sha1?: string;
  md5?: string;
}

export interface BuildPublicReleaseInfo {
  name: string;
  updateType: "Suggested" | "Forced";
  distribution: string;
  countries: string[];
  activatedAt: string;
  releaseConfiguration?: {
    message?: string;
    fallbackUrl?: string;
    fallbackMessage?: string;
  };
}

export interface BuildDetail extends Build {
  applicationId?: string;
  platform?: string;
  isAppchargeApproved?: boolean;
  changelog?: string;
  updatedAt?: string;
  extractedAt?: string;
  file?: BuildFileInfo;
  appMetadata?: BuildAppMetadata;
  signingInfo?: BuildSigningInfo;
  permissions: string[];
  publicRelease?: BuildPublicReleaseInfo;
}

/** Deterministic pseudo-hex id so mock rows are stable across reloads. */
function mockBuildId(seed: number): string {
  let id = "";
  let x = seed + 1;
  while (id.length < 24) {
    x = (x * 48271) % 2147483647;
    id += x.toString(16);
  }
  return id.slice(0, 24);
}

/** 50 older builds below version 3.3.7 / code #137, mostly deactivated. */
function historicalBuilds(count: number): Build[] {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const builds: Build[] = [];
  let major = 3;
  let minor = 3;
  let patch = 6;
  for (let i = 0; i < count; i++) {
    const monthsBack = i + 12; // continue backwards from the curated rows
    const year = 2026 - Math.ceil((monthsBack - 6) / 12);
    const month = months[(18 - monthsBack + 120) % 12];
    const day = String(3 + ((i * 7) % 24)).padStart(2, "0");
    builds.push({
      buildId: mockBuildId(i),
      versionCode: `#${136 - i}`,
      versionName: `${major}.${minor}.${patch}`,
      status: i % 11 === 5 ? "Full Release" : "Deactivated",
      dateCreated: `${month} ${day}, ${year} 09:00`,
      installs: Math.max(4800, 340000 - i * 6300),
    });
    patch -= 1;
    if (patch < 0) {
      patch = 9;
      minor -= 1;
      if (minor < 0) {
        minor = 9;
        major -= 1;
      }
    }
  }
  return builds;
}

/* Mock data shaped like the Figma table content; swap for the API result.
 * Filtering/sorting stays in the page layer so server-side pagination can
 * replace it without UI changes. */
export const MOCK_BUILDS: Build[] = [
  { buildId: "67917cdb797ba87ad97f3a1e", versionCode: "#148", versionName: "3.5.0", status: "Pending Review", dateCreated: "Jun 28, 2026 09:00", installs: 0 },
  { buildId: "58f01aa2bc45de9812c07b3d", versionCode: "#147", versionName: "3.4.9", status: "Review Failed", dateCreated: "Jun 21, 2026 14:30", installs: 0, error: { code: "PACKAGE_MISMATCH", message: "APK could not be parsed: package name \"com.mygame.appdirect.beta\" does not match the registered package \"com.appcharge.galacticquest\"." } },
  { buildId: "4ac9f7e310bd52c68e94d1f2", versionCode: "#146", versionName: "3.4.8", status: "Ready for Testing", dateCreated: "Jun 14, 2026 11:00", installs: 26 },
  { buildId: "39d84b5c21fa07e964b8a0c5", versionCode: "#145", versionName: "3.4.7", status: "Testing Active", dateCreated: "Jun 02, 2026 16:45", installs: 412 },
  { buildId: "2be7a3d90c4f18b57da6e394", versionCode: "#144", versionName: "3.4.6", status: "Selective Release", dateCreated: "May 19, 2026 10:15", installs: 18250 },
  { buildId: "1cf62e8047ab39d246c5f7e8", versionCode: "#143", versionName: "3.4.5", status: "Full Release", dateCreated: "May 04, 2026 08:00", installs: 231904 },
  { buildId: "0da51f7936bc28e135b4a6d7", versionCode: "#142", versionName: "3.4.2", status: "Full Release", dateCreated: "Apr 20, 2026 13:20", installs: 512330 },
  { buildId: "f9c40e6825ab17d024a3b5c6", versionCode: "#141", versionName: "3.4.1", status: "Deactivated", dateCreated: "Apr 02, 2026 09:30", installs: 498112 },
  { buildId: "e8b39d5714fa06c913a2b4c5", versionCode: "#140", versionName: "3.4.0", status: "Deactivated", dateCreated: "Mar 15, 2026 15:00", installs: 460871 },
  { buildId: "d7a28c4603e9f5b802a1c3d4", versionCode: "#139", versionName: "3.3.9", status: "Deactivated", dateCreated: "Feb 27, 2026 12:45", installs: 421356 },
  { buildId: "c6918b3592d8e4a791b0d2e3", versionCode: "#138", versionName: "3.3.8", status: "Deactivated", dateCreated: "Feb 09, 2026 17:10", installs: 389540 },
  { buildId: "b5807a2481c7d39680a9c1f2", versionCode: "#137", versionName: "3.3.7", status: "Deactivated", dateCreated: "Jan 20, 2026 09:00", installs: 352289 },
  ...historicalBuilds(50),
];
