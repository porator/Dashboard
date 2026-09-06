import type { FlowContext, StepResult } from "./flow-steps";

function formatData(data: unknown): string {
  if (data === undefined) return "";
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

function statusSymbol(status: StepResult["status"]): string {
  switch (status) {
    case "success":
      return "PASS";
    case "failure":
      return "FAIL";
    case "skipped":
      return "SKIP";
  }
}

/** Plain-text export of flow context + step results for sharing/debugging. */
export function formatFlowLog(results: StepResult[], ctx: FlowContext): string {
  const lines: string[] = [
    `Flow test log — ${new Date().toISOString()}`,
    "",
    "Context:",
    formatData(ctx),
    "",
    `Results (${results.length} steps):`,
    "",
  ];

  for (const [index, result] of results.entries()) {
    lines.push(`${index + 1}. [${statusSymbol(result.status)}] ${result.label} (${result.stepId})`);
    if (result.durationMs > 0) {
      lines.push(`   duration: ${result.durationMs}ms`);
    }
    if (result.error) {
      lines.push(`   error: ${result.errorCode ? `[${result.errorCode}] ` : ""}${result.error}`);
    }
    if (result.data !== undefined) {
      lines.push("   data:");
      for (const line of formatData(result.data).split("\n")) {
        lines.push(`     ${line}`);
      }
    }
    lines.push("");
  }

  const failed = results.filter((r) => r.status === "failure").length;
  const passed = results.filter((r) => r.status === "success").length;
  const skipped = results.filter((r) => r.status === "skipped").length;
  lines.push(`Summary: ${passed} passed, ${failed} failed, ${skipped} skipped`);

  return lines.join("\n");
}

export function summarizeFlowResults(results: StepResult[]): {
  passed: number;
  failed: number;
  skipped: number;
  total: number;
} {
  return {
    passed: results.filter((r) => r.status === "success").length,
    failed: results.filter((r) => r.status === "failure").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    total: results.length,
  };
}

export async function copyFlowLog(results: StepResult[], ctx: FlowContext): Promise<void> {
  const text = formatFlowLog(results, ctx);
  await navigator.clipboard.writeText(text);
}
