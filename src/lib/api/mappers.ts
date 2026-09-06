import type {
  Build,
  BuildDetail,
  BuildError,
  BuildStatus,
} from "../../pages/builds/builds-data";
import type { PublicRelease, ReleaseStatus as PublicReleaseStatus, UpdateType } from "../../pages/public-releases/public-releases-data";
import { buildDistribution } from "../../pages/public-releases/public-releases-data";
import {
  LEGACY_UPDATE_PENDING_STATUS,
  TestReleaseEventStatus,
  testReleaseEventStatusLabel,
  type ReleaseStatus,
  type TestRelease,
  type TestReleaseTester,
  type TesterAssignmentStatus,
} from "../../pages/test-releases/test-releases-data";
import type { Tester } from "../../pages/testers/testers-data";
import { COUNTRY_CODE_TO_NAME } from "./countries";

const API_BUILD_STATUS_TO_UI: Record<string, BuildStatus> = {
  processing: "Pending Review",
  pending_extraction: "Pending Review",
  pending_review: "Pending Review",
  extraction_failed: "Review Failed",
  review_failed: "Review Failed",
  ready_for_testing: "Ready for Testing",
  testing_active: "Testing Active",
  TESTING_ACTIVE: "Testing Active",
  testing_failed: "Review Failed",
  TESTING_FAILED: "Review Failed",
  selective: "Selective Release",
  release_active: "Full Release",
  RELEASE_ACTIVE: "Full Release",
  deactivated: "Deactivated",
  DEACTIVATED: "Deactivated",
  replaced: "Replaced",
  REPLACED: "Replaced",
};

const API_TR_STATUS_TO_UI: Record<string, ReleaseStatus> = {
  READY_FOR_TESTING: "Ready for Testing",
  ready_for_testing: "Ready for Testing",
  ACTIVE_TESTING: "Active Testing",
  active_testing: "Active Testing",
  DEACTIVATED: "Deactivated",
  deactivated: "Deactivated",
  FAILED: "Deactivated",
  failed: "Deactivated",
  FINISHED: "Deactivated",
  finished: "Deactivated",
};


const API_TESTER_EVENT_STATUS_TO_UI: Record<string, TesterAssignmentStatus> = {
  [TestReleaseEventStatus.PERMISSION_REQUESTED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.PERMISSION_REQUESTED,
  ),
  PERMISSION_REQUESTED: testReleaseEventStatusLabel(TestReleaseEventStatus.PERMISSION_REQUESTED),
  [TestReleaseEventStatus.PERMISSION_GRANTED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.PERMISSION_GRANTED,
  ),
  PERMISSION_GRANTED: testReleaseEventStatusLabel(TestReleaseEventStatus.PERMISSION_GRANTED),
  [TestReleaseEventStatus.PERMISSION_DENIED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.PERMISSION_DENIED,
  ),
  PERMISSION_DENIED: testReleaseEventStatusLabel(TestReleaseEventStatus.PERMISSION_DENIED),
  [TestReleaseEventStatus.DOWNLOAD_STARTED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.DOWNLOAD_STARTED,
  ),
  DOWNLOAD_STARTED: testReleaseEventStatusLabel(TestReleaseEventStatus.DOWNLOAD_STARTED),
  [TestReleaseEventStatus.DOWNLOAD_COMPLETED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.DOWNLOAD_COMPLETED,
  ),
  DOWNLOAD_COMPLETED: testReleaseEventStatusLabel(TestReleaseEventStatus.DOWNLOAD_COMPLETED),
  DOWNLOAD_ENDED: testReleaseEventStatusLabel(TestReleaseEventStatus.DOWNLOAD_COMPLETED),
  download_ended: testReleaseEventStatusLabel(TestReleaseEventStatus.DOWNLOAD_COMPLETED),
  [TestReleaseEventStatus.DOWNLOAD_FAILED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.DOWNLOAD_FAILED,
  ),
  DOWNLOAD_FAILED: testReleaseEventStatusLabel(TestReleaseEventStatus.DOWNLOAD_FAILED),
  [TestReleaseEventStatus.INSTALLATION_STARTED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.INSTALLATION_STARTED,
  ),
  INSTALLATION_STARTED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_STARTED),
  INSTALL_STARTED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_STARTED),
  install_started: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_STARTED),
  [TestReleaseEventStatus.INSTALLATION_COMPLETED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.INSTALLATION_COMPLETED,
  ),
  INSTALLATION_COMPLETED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  INSTALL_COMPLETED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  install_completed: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  INSTALLATION_SUCCESS: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  installation_success: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  INSTALLED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  installed: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_COMPLETED),
  [TestReleaseEventStatus.INSTALLATION_FAILED]: testReleaseEventStatusLabel(
    TestReleaseEventStatus.INSTALLATION_FAILED,
  ),
  INSTALLATION_FAILED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_FAILED),
  INSTALL_FAILED: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_FAILED),
  install_failed: testReleaseEventStatusLabel(TestReleaseEventStatus.INSTALLATION_FAILED),
  UPDATE_PENDING: LEGACY_UPDATE_PENDING_STATUS,
  updatePending: LEGACY_UPDATE_PENDING_STATUS,
  update_pending: LEGACY_UPDATE_PENDING_STATUS,
};

function mapTesterEventStatus(raw: string | undefined): TesterAssignmentStatus {
  if (!raw) return LEGACY_UPDATE_PENDING_STATUS;
  return (
    API_TESTER_EVENT_STATUS_TO_UI[raw] ??
    API_TESTER_EVENT_STATUS_TO_UI[raw.toLowerCase()] ??
    LEGACY_UPDATE_PENDING_STATUS
  );
}

function formatTimeLocal(d: Date): string {
  return [
    String(d.getHours()).padStart(2, "0"),
    String(d.getMinutes()).padStart(2, "0"),
  ].join(":");
}

function formatDisplayDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
  return `${date} ${formatTimeLocal(d)}`;
}

function formatShortDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const date = [
    String(d.getDate()).padStart(2, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    d.getFullYear(),
  ].join("/");
  return `${date} ${formatTimeLocal(d)}`;
}

/** Matches mock `formatApiDate`: YYYY-MM-DD HH:mm */
function formatApiDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toISOString().slice(0, 16).replace("T", " ");
}

function formatVersionCode(code: number | null | undefined): string {
  if (code == null) return "—";
  return `#${code}`;
}

interface ApiBuildErrorPayload {
  code?: string | number;
  name?: string;
  message?: string;
}

export interface ApiBuildItem {
  _id?: string;
  buildId?: string;
  applicationId?: string | null;
  platform?: string;
  versionCode?: number | null;
  versionName?: string | null;
  status?: string;
  isAppchargeApproved?: boolean;
  createdAt?: string;
  updatedAt?: string;
  installs?: number;
  changelog?: string;
  buildInfo?: {
    readAt?: string;
    distribution?: {
      versionCode?: number;
      versionName?: string;
      minSdkVersion?: number;
      targetSdkVersion?: number;
      applicationName?: string;
      buildVariant?: string;
      permissions?: string[];
      nativeCodeAbis?: string[];
    };
    file?: {
      sizeBytes?: number;
      installationSizeBytes?: number;
      totalSizeBytes?: number;
      sha256?: string;
    };
    signingInfo?: {
      dn?: string;
      sha256?: string;
      sha1?: string;
      md5?: string;
    };
    error?: string | ApiBuildErrorPayload;
  };
  publicRelease?: {
    name?: string;
    updateType?: string;
    countries?: string[];
    activatedAt?: string;
    releaseConfiguration?: {
      message?: string;
      fallbackUrl?: string;
      fallbackMessage?: string;
    };
  };
  error?: string | ApiBuildErrorPayload;
}

function normalizeBuildError(
  raw: string | ApiBuildErrorPayload | null | undefined,
): BuildError | undefined {
  if (!raw) return undefined;
  if (typeof raw === "string") {
    return raw.trim() ? { message: raw.trim() } : undefined;
  }
  const message = raw.message?.trim();
  const name = raw.name?.trim();
  if (!message && !name && raw.code == null) return undefined;
  return {
    message: message || name || "An error occurred",
    ...(raw.code != null ? { code: raw.code } : {}),
    ...(name ? { name } : {}),
  };
}

function mapPublicReleaseInfo(
  raw: NonNullable<ApiBuildItem["publicRelease"]>,
): BuildDetail["publicRelease"] {
  const countryCodes = raw.countries ?? [];
  const countryNames = countryCodes.map(
    (c) => COUNTRY_CODE_TO_NAME[c.toUpperCase()] ?? c,
  );
  const distributionType = countryCodes.length === 0 ? "Global" : "Selective";
  const distribution = buildDistribution(distributionType, countryNames, countryCodes);
  return {
    name: raw.name ?? "—",
    updateType: raw.updateType?.toUpperCase() === "FORCED" ? "Forced" : "Suggested",
    activatedAt: formatShortDate(raw.activatedAt),
    releaseConfiguration: raw.releaseConfiguration,
    ...distribution,
  };
}

export function mapApiBuildDetail(item: ApiBuildItem): BuildDetail {
  const base = mapApiBuild(item);
  const info = item.buildInfo;
  const dist = info?.distribution;
  const file = info?.file;
  const signing = info?.signingInfo;
  return {
    ...base,
    applicationId: item.applicationId ?? undefined,
    platform: item.platform,
    isAppchargeApproved: item.isAppchargeApproved,
    changelog: item.changelog?.trim() || undefined,
    updatedAt: formatDisplayDate(item.updatedAt),
    extractedAt: formatDisplayDate(info?.readAt),
    ...(file?.sha256
      ? {
          file: {
            sizeBytes: file.sizeBytes ?? 0,
            installationSizeBytes: file.installationSizeBytes ?? 0,
            totalSizeBytes: file.totalSizeBytes ?? 0,
            sha256: file.sha256,
          },
        }
      : {}),
    ...(dist
      ? {
          appMetadata: {
            applicationName: dist.applicationName,
            minSdkVersion: dist.minSdkVersion,
            targetSdkVersion: dist.targetSdkVersion,
            buildVariant: dist.buildVariant,
            nativeCodeAbis: dist.nativeCodeAbis ?? [],
          },
        }
      : {}),
    ...(signing ? { signingInfo: signing } : {}),
    permissions: dist?.permissions ?? [],
    ...(item.publicRelease ? { publicRelease: mapPublicReleaseInfo(item.publicRelease) } : {}),
  };
}

export function mapApiBuild(item: ApiBuildItem): Build {
  const distribution = item.buildInfo?.distribution;
  const rawStatus = item.status ?? "";
  const statusKey = rawStatus.toLowerCase();
  let uiStatus = API_BUILD_STATUS_TO_UI[rawStatus] ?? API_BUILD_STATUS_TO_UI[statusKey];
  if (!uiStatus) {
    uiStatus = "Pending Review";
  }
  const versionCode = item.versionCode ?? distribution?.versionCode;
  const versionName = item.versionName ?? distribution?.versionName ?? "—";
  const error =
    normalizeBuildError(item.error) ??
    normalizeBuildError(item.buildInfo?.error);
  return {
    buildId: item._id ?? item.buildId ?? "",
    versionCode: formatVersionCode(versionCode),
    versionName: versionName === "—" ? versionName : String(versionName),
    status: uiStatus,
    dateCreated: formatDisplayDate(item.createdAt),
    installs: item.installs ?? 0,
    apiStatus: rawStatus,
    ...(versionCode != null ? { versionCodeRaw: versionCode } : {}),
    ...(item.applicationId ? { applicationId: item.applicationId } : {}),
    ...(error ? { error } : {}),
  };
}

export interface ApiTesterItem {
  customerId: string;
  currentVersionCode?: number | string | null;
  status?: string;
  addedAt?: string;
  createdAt?: string;
  active?: boolean;
}

export function mapApiTester(item: ApiTesterItem): Tester & { active: boolean } {
  const addedAt = item.addedAt ?? item.createdAt;
  const active = item.active !== false;
  const isUpdatePending =
    item.status === "updatePending" || item.status === "UPDATE_PENDING";
  let status: Tester["status"];
  if (!active) {
    status = "Inactive";
  } else if (isUpdatePending) {
    status = "Update Pending";
  } else {
    status = "Installed";
  }
  return {
    customerId: item.customerId,
    currentVersion:
      item.currentVersionCode != null && String(item.currentVersionCode).trim() !== ""
        ? String(item.currentVersionCode)
        : "--",
    status,
    added: formatShortDate(addedAt),
    active,
  };
}

export interface ApiTestReleaseItem {
  versionCode: number;
  versionName?: string | null;
  name: string;
  status?: string;
  testerCount?: number;
  createdAt?: string;
  testers?: Array<{
    customerId?: string;
    playerId?: string;
    status?: string;
    statusUpdatedAt?: string;
    updatedAt?: string;
    statusUpdated?: string;
  }>;
}

export function mapApiTestRelease(item: ApiTestReleaseItem): TestRelease {
  const statusKey = item.status ?? "";
  const testers: TestReleaseTester[] = (item.testers ?? []).map((t) => {
    const updatedAt = t.statusUpdatedAt ?? t.updatedAt;
    return {
      playerId: t.customerId ?? t.playerId ?? "",
      status: mapTesterEventStatus(t.status),
      statusUpdated: updatedAt ? formatApiDate(updatedAt) : (t.statusUpdated ?? "—"),
    };
  });
  return {
    id: String(item.versionCode),
    name: item.name,
    versionCode: item.versionCode,
    versionName: item.versionName ?? "—",
    status:
      API_TR_STATUS_TO_UI[statusKey] ??
      API_TR_STATUS_TO_UI[statusKey.toLowerCase()] ??
      "Active Testing",
    createdAt: formatApiDate(item.createdAt),
    testerCount: item.testerCount ?? testers.length,
    testers,
  };
}

export interface ApiPublicReleaseItem {
  id: string;
  name?: string | null;
  versionCode?: number | null;
  versionName?: string | null;
  updateType?: string | null;
  distribution?: string | null;
  status?: string;
  activatedAt?: string | null;
  countries?: string[];
  publicRelease?: {
    countries?: string[];
  };
}

function mapUpdateType(raw: string | null | undefined): UpdateType {
  return raw?.toUpperCase() === "FORCED" ? "Forced" : "Suggested";
}

function mapPublicReleaseStatus(
  raw: string | undefined,
  distributionType: "Global" | "Selective",
): PublicReleaseStatus {
  const key = (raw ?? "").toLowerCase();
  if (key === "replaced") return "Replaced";
  if (key === "release_active") {
    return distributionType === "Global"
      ? "Global Release Active"
      : "Selective Release Active";
  }
  return "Rolling Out";
}

export function mapApiPublicRelease(item: ApiPublicReleaseItem): PublicRelease {
  const versionName = item.versionName ?? "—";
  const versionCode = item.versionCode;
  const build =
    versionCode != null ? `${versionName} (${formatVersionCode(versionCode)})` : versionName;
  const countryCodes =
    item.countries ?? item.publicRelease?.countries ?? [];
  const distRaw = (item.distribution ?? "").toUpperCase();
  const isGlobal =
    distRaw === "GLOBAL" ||
    (distRaw !== "SELECTIVE" && countryCodes.length === 0);
  const countryNames = countryCodes.map(
    (c) => COUNTRY_CODE_TO_NAME[c.toUpperCase()] ?? c,
  );
  const distributionType = isGlobal ? "Global" : "Selective";
  const dist = buildDistribution(distributionType, countryNames, countryCodes);
  return {
    id: item.id,
    name: item.name ?? "—",
    build,
    updateType: mapUpdateType(item.updateType),
    status: mapPublicReleaseStatus(item.status, distributionType),
    created: formatShortDate(item.activatedAt),
    ...dist,
  };
}

export function parseVersionCodeFromBuildLabel(build: string): number {
  const hashMatch = build.match(/#(\d+)/);
  if (hashMatch) return Number(hashMatch[1]);
  const parenMatch = build.match(/\((\d+)\)/);
  if (parenMatch) return Number(parenMatch[1]);
  const n = Number(build);
  if (Number.isFinite(n)) return n;
  throw new Error(`Cannot parse version code from build label: ${build}`);
}

/** Raw API statuses meaning "uploaded, awaiting aapt2/signing metadata extraction". */
export const PROCESSING_API_STATUSES = new Set([
  "processing",
  "pending_extraction",
  "PROCESSING",
  "PENDING_EXTRACTION",
]);

/** Raw API statuses that should trigger periodic build list refresh. */
export const POLLING_API_STATUSES = new Set([
  "processing",
  "pending_extraction",
  "pending_review",
]);

export const DEACTIVATE_ALLOWED_API_STATUSES = new Set([
  "processing",
  "pending_review",
  "ready_for_testing",
  "testing_active",
  "PROCESSING",
  "PENDING_REVIEW",
  "READY_FOR_TESTING",
  "TESTING_ACTIVE",
  "pending_extraction",
  "PENDING_EXTRACTION",
]);
