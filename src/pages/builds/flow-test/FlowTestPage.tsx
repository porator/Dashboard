import { useCallback, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { uploadApkToS3 } from "../../../lib/api";
import { Breadcrumb } from "../../../components/ui/Breadcrumb";
import { Button } from "../../../components/ui/button";
import {
  FLOW_SECTION_LABELS,
  FLOW_STEPS,
  FULL_FLOW_STEP_IDS,
  getFlowStep,
  getStepsForAutomatedRun,
  type FlowContext,
  type FlowSection,
  type StepResult,
} from "./flow-steps";
import { runFlowSteps, runSingleStep } from "./run-flow";
import { copyFlowLog, summarizeFlowResults } from "./format-flow-log";

const SECTION_ORDER: FlowSection[] = [
  "builds",
  "upload",
  "testers",
  "test-releases",
  "public-releases",
];

function statusTone(status: StepResult["status"]): string {
  switch (status) {
    case "success":
      return "text-green-600";
    case "failure":
      return "text-red-500";
    case "skipped":
      return "text-zinc-500";
  }
}

function statusLabel(status: StepResult["status"]): string {
  switch (status) {
    case "success":
      return "✓";
    case "failure":
      return "✗";
    case "skipped":
      return "–";
  }
}

function formatData(data: unknown): string {
  if (data === undefined) return "";
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

export function FlowTestPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [ctx, setCtx] = useState<FlowContext>({});
  const [results, setResults] = useState<StepResult[]>([]);
  const [running, setRunning] = useState(false);
  const [runningStepId, setRunningStepId] = useState<string | null>(null);
  const [includeDestructive, setIncludeDestructive] = useState(false);
  const [runFromStepId, setRunFromStepId] = useState(FULL_FLOW_STEP_IDS[0] ?? "get-builds");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  const stepsBySection = useMemo(() => {
    const map = new Map<FlowSection, typeof FLOW_STEPS>();
    for (const section of SECTION_ORDER) {
      map.set(
        section,
        FLOW_STEPS.filter((s) => s.section === section),
      );
    }
    return map;
  }, []);

  const resultSummary = useMemo(() => summarizeFlowResults(results), [results]);

  const appendResult = useCallback((result: StepResult) => {
    setResults((prev) => [...prev, result]);
  }, []);

  const handleStepComplete = useCallback(
    (result: StepResult, nextCtx: FlowContext) => {
      appendResult(result);
      setCtx(nextCtx);
    },
    [appendResult],
  );

  const runAutomated = useCallback(
    async (stepIds?: string[], fromStepId?: string) => {
      if (running) return;
      setRunning(true);
      setRunningStepId(null);

      const steps = getStepsForAutomatedRun({
        stepIds,
        includeDestructive,
      });
      const fromIndex =
        fromStepId != null
          ? Math.max(0, steps.findIndex((s) => s.id === fromStepId))
          : 0;

      try {
        const { results: flowResults, ctx: nextCtx } = await runFlowSteps(steps, ctx, {
          fromIndex,
          stopOnFailure: false,
          includeDestructive,
          automated: true,
          attemptAllSteps: true,
          onStepComplete: handleStepComplete,
        });
        setCtx(nextCtx);
        const { passed, failed, skipped, total } = summarizeFlowResults(flowResults);
        if (failed > 0) {
          toast.warning(`Flow finished — ${passed}/${total} passed, ${failed} failed, ${skipped} skipped`);
        } else {
          toast.success(`Flow finished — ${passed}/${total} passed${skipped > 0 ? `, ${skipped} skipped` : ""}`);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Flow run failed");
      } finally {
        setRunning(false);
      }
    },
    [ctx, handleStepComplete, includeDestructive, running],
  );

  const runOneStep = useCallback(
    async (stepId: string) => {
      if (running) return;
      const step = getFlowStep(stepId);
      if (!step) return;

      setRunning(true);
      setRunningStepId(stepId);
      try {
        const { result, ctx: nextCtx } = await runSingleStep(step, ctx);
        appendResult(result);
        setCtx(nextCtx);
        if (result.status === "success") {
          toast.success(`${step.label} succeeded`);
        } else {
          toast.error(result.error ?? `${step.label} failed`);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Step failed");
      } finally {
        setRunning(false);
        setRunningStepId(null);
      }
    },
    [appendResult, ctx, running],
  );

  async function handleUploadApk(file: File) {
    if (!ctx.uploadUrl) {
      toast.error('Run "Request upload URL" first');
      return;
    }
    setRunning(true);
    setUploadProgress(0);
    const started = performance.now();
    try {
      await uploadApkToS3(ctx.uploadUrl, file, (loaded, total) => {
        setUploadProgress(Math.round((loaded / total) * 100));
      });
      appendResult({
        stepId: "upload-apk-s3",
        label: "Upload APK to S3",
        section: "upload",
        status: "success",
        durationMs: Math.round(performance.now() - started),
        data: { buildId: ctx.pendingUploadBuildId ?? ctx.buildId, fileName: file.name },
      });
      toast.success("APK uploaded");
    } catch (err) {
      appendResult({
        stepId: "upload-apk-s3",
        label: "Upload APK to S3",
        section: "upload",
        status: "failure",
        durationMs: Math.round(performance.now() - started),
        error: err instanceof Error ? err.message : "Upload failed",
      });
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setRunning(false);
      setUploadProgress(null);
    }
  }

  if (!import.meta.env.DEV) {
    return <Navigate to="/app-direct/builds" replace />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-4">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate("/app-direct/builds") },
          { label: "Builds", onNavigate: () => navigate("/app-direct/builds") },
          { label: "Penetration test" },
        ]}
      />

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Penetration test</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manual and automated API flow checks (dev only). Uses your configured{" "}
            <code className="text-xs">VITE_PUBLISHER_ID</code>.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/app-direct/builds")}>
          Back to Builds
        </Button>
      </div>

      <div className="mt-4 rounded-[10px] border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-medium text-zinc-900">Context</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm">
            <span className="text-zinc-500">Build ID</span>
            <input
              value={ctx.buildId ?? ""}
              onChange={(e) => setCtx((c) => ({ ...c, buildId: e.target.value || undefined }))}
              placeholder="Auto-filled by Get builds"
              className="mt-1 h-9 w-full rounded-[6px] border border-zinc-200 px-3 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-500">Version code</span>
            <input
              type="number"
              value={ctx.versionCode ?? ""}
              onChange={(e) => {
                const n = e.target.value ? Number(e.target.value) : undefined;
                setCtx((c) => ({ ...c, versionCode: Number.isFinite(n) ? n : undefined }));
              }}
              placeholder="Auto-filled"
              className="mt-1 h-9 w-full rounded-[6px] border border-zinc-200 px-3 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-500">Application ID</span>
            <input
              value={ctx.applicationId ?? ""}
              onChange={(e) =>
                setCtx((c) => ({ ...c, applicationId: e.target.value || undefined }))
              }
              placeholder="com.example.app"
              className="mt-1 h-9 w-full rounded-[6px] border border-zinc-200 px-3 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-500">Test customer ID</span>
            <input
              value={ctx.testCustomerId ?? ""}
              onChange={(e) =>
                setCtx((c) => ({ ...c, testCustomerId: e.target.value || undefined }))
              }
              placeholder="cus_…"
              className="mt-1 h-9 w-full rounded-[6px] border border-zinc-200 px-3 text-sm"
            />
          </label>
        </div>
        {(ctx.apiStatus || ctx.testerId || ctx.publicReleaseId) && (
          <p className="mt-2 text-xs text-zinc-500">
            {ctx.apiStatus && <>Status: {ctx.apiStatus} · </>}
            {ctx.testerId && <>Tester: {ctx.testerId} · </>}
            {ctx.publicReleaseId && <>Public release: {ctx.publicReleaseId}</>}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          disabled={running}
          onClick={() => {
            setResults([]);
            void runAutomated(FULL_FLOW_STEP_IDS);
          }}
        >
          Run full flow
        </Button>
        <div className="flex items-center gap-2">
          <select
            value={runFromStepId}
            onChange={(e) => setRunFromStepId(e.target.value)}
            className="h-10 rounded-[6px] border border-zinc-200 bg-white px-2 text-sm"
            disabled={running}
          >
            {FULL_FLOW_STEP_IDS.map((id) => {
              const step = getFlowStep(id);
              return (
                <option key={id} value={id}>
                  {step?.label ?? id}
                </option>
              );
            })}
          </select>
          <Button
            variant="secondary"
            disabled={running}
            onClick={() => {
              setResults([]);
              void runAutomated(FULL_FLOW_STEP_IDS, runFromStepId);
            }}
          >
            Run from step
          </Button>
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          <input
            type="checkbox"
            checked={includeDestructive}
            onChange={(e) => setIncludeDestructive(e.target.checked)}
            disabled={running}
          />
          Include destructive steps
        </label>
        <Button
          variant="ghost"
          disabled={running || results.length === 0}
          onClick={() => {
            void copyFlowLog(results, ctx)
              .then(() => toast.success("Log copied to clipboard"))
              .catch(() => toast.error("Could not copy — check browser clipboard permission"));
          }}
        >
          Copy log
        </Button>
        <Button
          variant="ghost"
          disabled={running}
          onClick={() => {
            setResults([]);
            setExpandedResultId(null);
          }}
        >
          Clear log
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <div className="w-full shrink-0 overflow-auto rounded-[10px] border border-zinc-200 bg-white p-4 lg:w-[340px]">
          {SECTION_ORDER.map((section) => {
            const steps = stepsBySection.get(section) ?? [];
            if (steps.length === 0) return null;
            return (
              <div key={section} className="mb-5 last:mb-0">
                <h3 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  {FLOW_SECTION_LABELS[section]}
                </h3>
                <ul className="mt-2 space-y-1">
                  {steps.map((step) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => void runOneStep(step.id)}
                        className="flex w-full items-start justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-sm transition-colors hover:bg-zinc-50 disabled:opacity-50"
                      >
                        <span>
                          <span className="font-medium text-zinc-900">{step.label}</span>
                          {step.destructive && (
                            <span className="ml-1 text-xs text-red-500">destructive</span>
                          )}
                          {step.description && (
                            <span className="mt-0.5 block text-xs text-zinc-500">
                              {step.description}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-xs text-indigo-600">
                          {runningStepId === step.id ? "…" : "Run"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {section === "upload" && (
                  <div className="mt-2 border-t border-zinc-100 pt-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".apk,application/vnd.android.package-archive"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadApk(file);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={running || !ctx.uploadUrl}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload APK to S3
                    </Button>
                    {uploadProgress != null && (
                      <p className="mt-1 text-xs text-zinc-500">{uploadProgress}%</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-auto rounded-[10px] border border-zinc-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-zinc-900">Results</h3>
            {results.length > 0 && (
              <p className="text-xs text-zinc-500">
                <span className="text-green-600">{resultSummary.passed} passed</span>
                {" · "}
                <span className="text-red-500">{resultSummary.failed} failed</span>
                {" · "}
                <span>{resultSummary.skipped} skipped</span>
              </p>
            )}
          </div>
          {results.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              Run a step or the full flow to see results here.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {results.map((result, index) => {
                const key = `${result.stepId}-${index}`;
                const expanded = expandedResultId === key;
                return (
                  <li
                    key={key}
                    className="rounded-[6px] border border-zinc-100 bg-zinc-50/50 px-3 py-2 text-sm"
                  >
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 text-left"
                      onClick={() => setExpandedResultId(expanded ? null : key)}
                    >
                      <span className={statusTone(result.status)}>
                        {statusLabel(result.status)} {result.label}
                      </span>
                      <span className="shrink-0 text-xs text-zinc-500">
                        {result.durationMs > 0 ? `${result.durationMs}ms` : ""}
                      </span>
                    </button>
                    {result.error && (
                      <p className="mt-1 text-xs text-red-500">
                        {result.errorCode ? `[${result.errorCode}] ` : ""}
                        {result.error}
                      </p>
                    )}
                    {expanded && result.data !== undefined && (
                      <pre className="mt-2 max-h-48 overflow-auto rounded bg-zinc-900 p-2 text-xs text-zinc-100">
                        {formatData(result.data)}
                      </pre>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
