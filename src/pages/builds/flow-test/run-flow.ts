import { ApiError } from "../../../lib/api";
import type { FlowContext, FlowStep, StepResult } from "./flow-steps";

export interface RunFlowOptions {
  fromIndex?: number;
  stopOnFailure?: boolean;
  includeDestructive?: boolean;
  /** When true, skip steps whose canRun returns false. When false (manual single step), canRun is ignored. */
  automated?: boolean;
  /** When true with automated, attempt every step even if canRun is false. */
  attemptAllSteps?: boolean;
  onStepComplete?: (result: StepResult, ctx: FlowContext) => void;
}

export interface RunFlowOutcome {
  results: StepResult[];
  ctx: FlowContext;
}

function serializeError(err: unknown): { message: string; code?: string } {
  if (err instanceof ApiError) {
    return { message: err.message, code: err.code };
  }
  if (err instanceof Error) {
    return { message: err.message };
  }
  return { message: String(err) };
}

export async function runFlowSteps(
  steps: FlowStep[],
  initialCtx: FlowContext,
  options: RunFlowOptions = {},
): Promise<RunFlowOutcome> {
  const {
    fromIndex = 0,
    stopOnFailure = true,
    includeDestructive = false,
    automated = true,
    attemptAllSteps = false,
    onStepComplete,
  } = options;

  const results: StepResult[] = [];
  let ctx = { ...initialCtx };
  const slice = steps.slice(fromIndex);

  for (const step of slice) {
    if (step.destructive && !includeDestructive) {
      const skipped: StepResult = {
        stepId: step.id,
        label: step.label,
        section: step.section,
        status: "skipped",
        durationMs: 0,
        error: "Skipped — destructive steps excluded",
      };
      results.push(skipped);
      onStepComplete?.(skipped, ctx);
      continue;
    }

    if (automated && !attemptAllSteps && step.canRun && !step.canRun(ctx)) {
      const skipped: StepResult = {
        stepId: step.id,
        label: step.label,
        section: step.section,
        status: "skipped",
        durationMs: 0,
        error: "Skipped — prerequisites not met",
      };
      results.push(skipped);
      onStepComplete?.(skipped, ctx);
      continue;
    }

    const started = performance.now();
    try {
      const outcome = await step.run(ctx);
      if (outcome.ctxUpdates) {
        ctx = { ...ctx, ...outcome.ctxUpdates };
      }
      const result: StepResult = {
        stepId: step.id,
        label: step.label,
        section: step.section,
        status: "success",
        durationMs: Math.round(performance.now() - started),
        data: outcome.data,
      };
      results.push(result);
      onStepComplete?.(result, ctx);
    } catch (err) {
      const { message, code } = serializeError(err);
      const result: StepResult = {
        stepId: step.id,
        label: step.label,
        section: step.section,
        status: "failure",
        durationMs: Math.round(performance.now() - started),
        error: message,
        errorCode: code,
      };
      results.push(result);
      onStepComplete?.(result, ctx);
      if (stopOnFailure) break;
    }
  }

  return { results, ctx };
}

export async function runSingleStep(
  step: FlowStep,
  ctx: FlowContext,
): Promise<{ result: StepResult; ctx: FlowContext }> {
  const { results, ctx: nextCtx } = await runFlowSteps([step], ctx, {
    automated: false,
    stopOnFailure: true,
  });
  return { result: results[0]!, ctx: nextCtx };
}
