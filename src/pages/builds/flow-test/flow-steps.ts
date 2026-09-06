import {
  approveBuild,
  createNewBuild,
  completeUpload,
  deactivateBuild,
  fetchBuilds,
  fetchBuildDetail,
  getDownloadUrl,
  triggerBuildProcessing,
  fetchTesters,
  addTester,
  removeTester,
  fetchTestReleases,
  fetchTestReleaseDetail,
  createTestRelease,
  addTestersToRelease,
  markTestReleaseFailed,
  fetchPublicReleases,
  createPublicRelease,
  PROCESSING_API_STATUSES,
  DEACTIVATE_ALLOWED_API_STATUSES,
} from "../../../lib/api";

export type FlowSection =
  | "builds"
  | "upload"
  | "testers"
  | "test-releases"
  | "public-releases";

export interface FlowContext {
  buildId?: string;
  versionCode?: number;
  apiStatus?: string;
  applicationId?: string;
  testerId?: string;
  testReleaseVersionCode?: number;
  publicReleaseId?: string;
  /** Used by the add-tester step when set in the UI. */
  testCustomerId?: string;
  /** Set after create-new-build for upload-complete. */
  pendingUploadBuildId?: string;
  /** S3 presigned URL from create-new-build. */
  uploadUrl?: string;
}

export interface FlowStep {
  id: string;
  section: FlowSection;
  label: string;
  description?: string;
  destructive?: boolean;
  /** When false in automated runs, the step is skipped. Manual runs always attempt. */
  canRun?: (ctx: FlowContext) => boolean;
  run: (ctx: FlowContext) => Promise<{ data?: unknown; ctxUpdates?: Partial<FlowContext> }>;
}

export type StepStatus = "success" | "failure" | "skipped";

export interface StepResult {
  stepId: string;
  label: string;
  section: FlowSection;
  status: StepStatus;
  durationMs: number;
  data?: unknown;
  error?: string;
  errorCode?: string;
}

export const FLOW_SECTION_LABELS: Record<FlowSection, string> = {
  builds: "Builds",
  upload: "Upload",
  testers: "Testers",
  "test-releases": "Test Releases",
  "public-releases": "Public Releases",
};

/** Matches UI "Pending Review" — same statuses as mapApiBuild in mappers.ts. */
function isPendingReview(apiStatus?: string): boolean {
  const s = (apiStatus ?? "").toLowerCase();
  return (
    s === "processing" ||
    s === "pending_review" ||
    s === "pending_extraction" ||
    s.includes("pending review") ||
    s.includes("pending extraction")
  );
}

function isReadyForTesting(apiStatus?: string): boolean {
  const s = (apiStatus ?? "").toLowerCase();
  return s === "ready_for_testing" || s.includes("ready for testing");
}

function isProcessing(apiStatus?: string): boolean {
  if (!apiStatus) return false;
  return PROCESSING_API_STATUSES.has(apiStatus) || PROCESSING_API_STATUSES.has(apiStatus.toLowerCase());
}

function canDeactivate(apiStatus?: string): boolean {
  if (!apiStatus) return false;
  return (
    DEACTIVATE_ALLOWED_API_STATUSES.has(apiStatus) ||
    DEACTIVATE_ALLOWED_API_STATUSES.has(apiStatus.toLowerCase())
  );
}

export const FLOW_STEPS: FlowStep[] = [
  {
    id: "get-builds",
    section: "builds",
    label: "Get builds",
    description: "Lists builds and picks the first (or keeps the selected buildId).",
    run: async (ctx) => {
      const { items } = await fetchBuilds({ page: 1, limit: 100 });
      const selected =
        (ctx.buildId ? items.find((b) => b.buildId === ctx.buildId) : undefined) ??
        items[0];
      if (!selected) {
        return { data: { items, selected: null } };
      }
      return {
        data: { items, selected },
        ctxUpdates: {
          buildId: selected.buildId,
          versionCode: selected.versionCodeRaw,
          apiStatus: selected.apiStatus,
          applicationId: selected.applicationId,
        },
      };
    },
  },
  {
    id: "get-build-detail",
    section: "builds",
    label: "Get build detail",
    canRun: (ctx) => Boolean(ctx.buildId),
    run: async (ctx) => {
      const detail = await fetchBuildDetail(ctx.buildId!);
      if (!detail) throw new Error("Build not found");
      return {
        data: detail,
        ctxUpdates: {
          versionCode: detail.versionCodeRaw,
          apiStatus: detail.apiStatus,
          applicationId: detail.applicationId,
        },
      };
    },
  },
  {
    id: "get-download-url",
    section: "builds",
    label: "Get download URL",
    canRun: (ctx) => Boolean(ctx.buildId),
    run: async (ctx) => {
      const url = await getDownloadUrl(ctx.buildId!);
      return { data: { downloadUrl: url } };
    },
  },
  {
    id: "trigger-processing",
    section: "builds",
    label: "Trigger lambda processing",
    description: "Manual dev shortcut only — not part of Run full flow (SQS handles processing in ADM).",
    canRun: (ctx) => import.meta.env.DEV && Boolean(ctx.buildId) && isProcessing(ctx.apiStatus),
    run: async (ctx) => {
      const result = await triggerBuildProcessing(ctx.buildId!);
      const distribution = result.distribution;
      return {
        data: result,
        ctxUpdates: {
          apiStatus: "pending_review",
          applicationId:
            typeof distribution?.applicationId === "string"
              ? distribution.applicationId
              : ctx.applicationId,
          versionCode:
            distribution?.versionCode != null
              ? Number(distribution.versionCode)
              : ctx.versionCode,
        },
      };
    },
  },
  {
    id: "approve-build",
    section: "builds",
    label: "Approve build",
    canRun: (ctx) => Boolean(ctx.buildId) && isPendingReview(ctx.apiStatus),
    run: async (ctx) => {
      if (isReadyForTesting(ctx.apiStatus)) {
        return {
          data: { approved: false, skipped: true, reason: "Already ready_for_testing" },
        };
      }
      await approveBuild(ctx.buildId!);
      const detail = await fetchBuildDetail(ctx.buildId!);
      return {
        data: { approved: true, detail },
        ctxUpdates: {
          apiStatus: detail?.apiStatus ?? "ready_for_testing",
          versionCode: detail?.versionCodeRaw ?? ctx.versionCode,
          applicationId: detail?.applicationId ?? ctx.applicationId,
        },
      };
    },
  },
  {
    id: "deactivate-build",
    section: "builds",
    label: "Deactivate build",
    destructive: true,
    canRun: (ctx) => Boolean(ctx.buildId) && canDeactivate(ctx.apiStatus),
    run: async (ctx) => {
      await deactivateBuild(ctx.buildId!, ctx.apiStatus ?? "");
      return {
        data: { deactivated: true },
        ctxUpdates: { apiStatus: "deactivated" },
      };
    },
  },
  {
    id: "create-new-build",
    section: "upload",
    label: "Request upload URL (new build)",
    description: "Uses applicationId + versionCode from context (increment versionCode in UI if needed).",
    canRun: (ctx) => Boolean(ctx.applicationId && ctx.versionCode != null),
    run: async (ctx) => {
      const nextVersionCode = (ctx.versionCode ?? 0) + 1;
      const result = await createNewBuild({
        applicationId: ctx.applicationId!,
        versionCode: nextVersionCode,
        changelog: "Flow test upload",
      });
      return {
        data: result,
        ctxUpdates: {
          pendingUploadBuildId: result.buildId,
          buildId: result.buildId,
          versionCode: nextVersionCode,
          uploadUrl: result.uploadUrl,
        },
      };
    },
  },
  {
    id: "complete-upload",
    section: "upload",
    label: "Register build (complete upload)",
    canRun: (ctx) => Boolean(ctx.pendingUploadBuildId ?? ctx.buildId),
    run: async (ctx) => {
      const buildId = ctx.pendingUploadBuildId ?? ctx.buildId!;
      await completeUpload(buildId);
      return {
        data: { buildId, registered: true },
        ctxUpdates: { buildId, apiStatus: "processing" },
      };
    },
  },
  {
    id: "get-testers",
    section: "testers",
    label: "Get testers",
    run: async () => {
      const { items } = await fetchTesters({ page: 1, limit: 100 });
      const active = items.find((t) => t.active) ?? items[0];
      return {
        data: { items, active },
        ctxUpdates: active ? { testerId: active.customerId } : {},
      };
    },
  },
  {
    id: "add-tester",
    section: "testers",
    label: "Add tester",
    description: "Requires testCustomerId in context (set in the panel above).",
    canRun: (ctx) => Boolean(ctx.testCustomerId?.trim()),
    run: async (ctx) => {
      const customerId = ctx.testCustomerId!.trim();
      await addTester(customerId);
      return {
        data: { customerId },
        ctxUpdates: { testerId: customerId },
      };
    },
  },
  {
    id: "remove-tester",
    section: "testers",
    label: "Remove tester",
    destructive: true,
    canRun: (ctx) => Boolean(ctx.testerId),
    run: async (ctx) => {
      await removeTester(ctx.testerId!);
      return { data: { removed: ctx.testerId } };
    },
  },
  {
    id: "get-test-releases",
    section: "test-releases",
    label: "Get test releases",
    run: async () => {
      const result = await fetchTestReleases({ page: 1, limit: 50 });
      return { data: result };
    },
  },
  {
    id: "create-test-release",
    section: "test-releases",
    label: "Create test release",
    canRun: (ctx) =>
      Boolean(ctx.buildId && ctx.versionCode != null && ctx.testerId) &&
      isReadyForTesting(ctx.apiStatus),
    run: async (ctx) => {
      const release = await createTestRelease({
        buildId: ctx.buildId!,
        name: `Flow test ${ctx.versionCode}`,
        versionCode: ctx.versionCode!,
        testerIds: [ctx.testerId!],
      });
      return {
        data: release,
        ctxUpdates: { testReleaseVersionCode: ctx.versionCode },
      };
    },
  },
  {
    id: "get-test-release-detail",
    section: "test-releases",
    label: "Get test release detail",
    canRun: (ctx) => ctx.testReleaseVersionCode != null,
    run: async (ctx) => {
      const detail = await fetchTestReleaseDetail(ctx.testReleaseVersionCode!);
      return { data: detail };
    },
  },
  {
    id: "add-testers-to-release",
    section: "test-releases",
    label: "Add testers to release",
    canRun: (ctx) => ctx.testReleaseVersionCode != null && Boolean(ctx.testerId),
    run: async (ctx) => {
      await addTestersToRelease(ctx.testReleaseVersionCode!, [ctx.testerId!]);
      return {
        data: { versionCode: ctx.testReleaseVersionCode, testerId: ctx.testerId },
      };
    },
  },
  {
    id: "mark-test-release-failed",
    section: "test-releases",
    label: "Mark test release as failed",
    destructive: true,
    canRun: (ctx) => ctx.testReleaseVersionCode != null,
    run: async (ctx) => {
      await markTestReleaseFailed(ctx.testReleaseVersionCode!);
      return { data: { failed: ctx.testReleaseVersionCode } };
    },
  },
  {
    id: "get-public-releases",
    section: "public-releases",
    label: "Get public releases",
    run: async () => {
      const result = await fetchPublicReleases({ page: 1, limit: 50 });
      return { data: result };
    },
  },
  {
    id: "create-public-release",
    section: "public-releases",
    label: "Create public release (global)",
    description: "Creates a SUGGESTED global release for the context versionCode.",
    canRun: (ctx) => ctx.versionCode != null,
    run: async (ctx) => {
      const release = await createPublicRelease({
        name: `Flow test public ${ctx.versionCode}`,
        versionCode: ctx.versionCode!,
        distribution: "GLOBAL",
        updateType: "SUGGESTED",
      });
      return {
        data: release,
        ctxUpdates: { publicReleaseId: release.id },
      };
    },
  },
];

/** Non-destructive automated happy-path (upload excluded — needs a file). */
export const FULL_FLOW_STEP_IDS: string[] = [
  "get-builds",
  "get-download-url",
  "get-build-detail",
  "approve-build",
  "get-testers",
  "get-test-releases",
  "create-test-release",
  "get-test-release-detail",
  "get-public-releases",
  "create-public-release",
];

export function getFlowStep(id: string): FlowStep | undefined {
  return FLOW_STEPS.find((s) => s.id === id);
}

export function getStepsForAutomatedRun(options: {
  stepIds?: string[];
  includeDestructive?: boolean;
} = {}): FlowStep[] {
  const ids = options.stepIds ?? FULL_FLOW_STEP_IDS;
  return ids
    .map((id) => getFlowStep(id))
    .filter((s): s is FlowStep => s != null)
    .filter((s) => options.includeDestructive || !s.destructive);
}
