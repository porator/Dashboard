import { apiConfig, requirePublisherId } from "./config";

export interface LambdaDistribution {
  applicationId?: string | null;
  versionCode?: number | string | null;
  versionName?: string | null;
}

export interface LambdaProcessingResult {
  distribution?: LambdaDistribution;
  error?: { message?: string; code?: string; name?: string } | null;
}

interface ProxyLambdaResponse {
  /** Present when the proxy itself failed before reaching the lambda (bad config, network). */
  error?: { message?: string };
  /** Present on a successful proxy round-trip, regardless of the lambda's own HTTP status. */
  status?: number;
  ok?: boolean;
  data?: unknown;
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const err = (data as { error?: { message?: string } }).error;
    if (err?.message) return err.message;
    const raw = (data as { _raw?: string })._raw;
    if (raw) return raw;
  }
  return fallback;
}

function proxyLambdaUrl(): string {
  const base = import.meta.env.BASE_URL ?? "/";
  const prefix = base.endsWith("/") ? base.slice(0, -1) : base;
  return prefix ? `${prefix}/proxy-lambda` : "/proxy-lambda";
}

/**
 * Manually triggers the aapt2/signing extraction lambda via the dev-server proxy
 * (`/proxy-lambda`). Production processing runs asynchronously via SQS after
 * Register Build (Complete Upload).
 */
export async function triggerLambdaProcessing(
  buildId: string,
  signedUrl: string,
): Promise<LambdaProcessingResult> {
  const res = await fetch(proxyLambdaUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bucketName: apiConfig.s3Bucket,
      publisherId: requirePublisherId(),
      fileName: `${buildId}.apk`,
      platform: apiConfig.platform,
      signedUrl,
    }),
  });

  const text = await res.text();
  let payload: ProxyLambdaResponse | null = null;
  try {
    payload = text ? (JSON.parse(text) as ProxyLambdaResponse) : null;
  } catch {
    payload = null;
  }

  if (!res.ok || !payload || payload.error) {
    throw new Error(
      payload?.error?.message
        ?? extractErrorMessage(payload?.data, `Processing trigger failed (${res.status})`),
    );
  }
  if (payload.ok === false) {
    throw new Error(extractErrorMessage(payload.data, `Processing failed (${payload.status ?? res.status})`));
  }

  const data = (payload.data ?? {}) as LambdaProcessingResult;
  if (data.error?.message) {
    throw new Error(data.error.message);
  }
  return data;
}
