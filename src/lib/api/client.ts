import { apiConfig } from "./config";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function readResponseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { _raw: text };
  }
}

/** Dev uses the Vite `/app-direct` proxy (same-origin); prod uses `VITE_API_BASE_URL` when set. */
function apiOrigin(): string {
  if (import.meta.env.DEV) {
    return window.location.origin;
  }
  return apiConfig.baseUrl || window.location.origin;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | undefined | null>,
): string {
  const root = apiOrigin();
  const base = new URL(path, root.endsWith("/") ? root : `${root}/`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value != null && value !== "") {
        base.searchParams.set(key, String(value));
      }
    }
  }
  return base.toString();
}

async function fetchApi(
  path: string,
  query: Record<string, string | number | undefined | null> | undefined,
  init: RequestInit,
): Promise<Response> {
  return fetch(buildUrl(path, query), init);
}

export async function apiJson<T>(
  method: string,
  path: string,
  options: { body?: unknown; query?: Record<string, string | number | undefined | null> } = {},
): Promise<T> {
  const res = await fetchApi(path, options.query, {
    method,
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = (await readResponseBody(res)) as {
    error?: { message?: string; code?: string; details?: unknown };
  };
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message ?? `Request failed (${res.status})`,
      res.status,
      data?.error?.code,
      data?.error?.details,
    );
  }
  return data as T;
}

/** DELETE with optional JSON body (ADM remove-tester expects publisherId in body). */
export async function apiDelete(
  path: string,
  options: { body?: unknown; query?: Record<string, string | number | undefined | null> } = {},
): Promise<void> {
  const res = await fetchApi(path, options.query, {
    method: "DELETE",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return;
  const data = (await readResponseBody(res)) as {
    error?: { message?: string; code?: string; details?: unknown };
  };
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message ?? `Request failed (${res.status})`,
      res.status,
      data?.error?.code,
      data?.error?.details,
    );
  }
}
