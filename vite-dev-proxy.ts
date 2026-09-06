import type { Plugin } from "vite";
import { loadEnv } from "vite";
import http from "node:http";
import https from "node:https";

function readBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function corsHeaders(origin: string | undefined) {
  return {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-S3-Upload-Url",
    "Access-Control-Max-Age": "86400",
  };
}

function isAllowedS3Url(uploadUrl: string): boolean {
  try {
    const { protocol, hostname } = new URL(uploadUrl);
    return (
      protocol === "https:" &&
      (hostname.endsWith(".amazonaws.com") || hostname.includes(".s3."))
    );
  } catch {
    return false;
  }
}

function normalizeBasePath(base: string): string {
  const trimmed = base.trim();
  if (!trimmed || trimmed === "/") return "";
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

function matchesDevProxyPath(url: string, base: string, segment: string): boolean {
  const path = (url.split("?")[0] ?? "").replace(/\/+$/, "") || "/";
  const prefix = normalizeBasePath(base);
  return path === `/${segment}` || (prefix !== "" && path === `${prefix}/${segment}`);
}

function usesMockLambda(lambdaUrl: string): boolean {
  const normalized = lambdaUrl.trim().toLowerCase();
  return normalized === "mock" || normalized === "internal" || normalized === "dev";
}

interface LambdaRequestBody {
  bucketName?: string;
  publisherId?: string;
  fileName?: string;
  platform?: string;
  signedUrl?: string;
}

function buildIdFromFileName(fileName: string): string {
  return fileName.replace(/\.apk$/i, "");
}

function mockVersionCode(buildId: string): number {
  const hash = buildId.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return 1_000_000 + (hash % 8_999_999);
}

function writeJson(
  res: http.ServerResponse,
  status: number,
  payload: unknown,
  origin: string | undefined,
): void {
  res.writeHead(status, { "Content-Type": "application/json", ...corsHeaders(origin) });
  res.end(JSON.stringify(payload));
}

async function handleMockLambda(
  body: Buffer,
  res: http.ServerResponse,
  origin: string | undefined,
  options: { fallbackReason?: string } = {},
): Promise<void> {
  let input: LambdaRequestBody = {};
  try {
    input = JSON.parse(body.toString("utf8")) as LambdaRequestBody;
  } catch {
    writeJson(res, 400, { error: { message: "Invalid JSON body" } }, origin);
    return;
  }

  const fileName = input.fileName ?? "app-release.apk";
  const buildId = buildIdFromFileName(fileName);
  const publisherId = input.publisherId ?? "";

  if (!buildId || !publisherId) {
    writeJson(res, 400, { error: { message: "buildId and publisherId are required" } }, origin);
    return;
  }

  const versionCode = mockVersionCode(buildId);
  const versionName = `9.${versionCode % 100}.0-mock`;
  const applicationId = "com.appdirect.flowtest";

  const distribution = { applicationId, versionCode, versionName };
  const data = {
    distribution,
    _mock: true,
    _note: "Dev mock only — production processing runs via SQS → Lambda (no webhook callback from here).",
    _fallbackReason: options.fallbackReason,
  };

  writeJson(res, 200, { status: 200, ok: true, data }, origin);
}

function forwardToLambda(
  body: Buffer,
  lambdaUrl: string,
  res: http.ServerResponse,
  origin: string | undefined,
  onConnectionError: (err: Error) => void,
): void {
  let target: URL;
  try {
    target = new URL(lambdaUrl);
  } catch {
    writeJson(res, 400, { error: { message: "Invalid VITE_LAMBDA_URL" } }, origin);
    return;
  }

  const transport = target.protocol === "https:" ? https : http;
  const proxyReq = transport.request(
    {
      hostname: target.hostname,
      port: target.port || (target.protocol === "https:" ? 443 : 80),
      path: target.pathname + target.search,
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": body.length },
    },
    (proxyRes) => {
      const chunks: Buffer[] = [];
      proxyRes.on("data", (c) => chunks.push(c));
      proxyRes.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        let data: unknown = null;
        try {
          data = raw ? JSON.parse(raw) : null;
        } catch {
          data = { _raw: raw };
        }
        const ok = (proxyRes.statusCode ?? 500) >= 200 && (proxyRes.statusCode ?? 500) < 300;
        writeJson(res, proxyRes.statusCode ?? 502, { status: proxyRes.statusCode, ok, data }, origin);
      });
    },
  );
  proxyReq.on("error", (err) => onConnectionError(err));
  proxyReq.write(body);
  proxyReq.end();
}

/** Dev-only proxies for lambda and S3 uploads. /app-direct/* uses Vite server.proxy. */
export function appDirectDevProxyPlugin(): Plugin {
  return {
    name: "app-direct-dev-proxy",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, "");
      const lambdaUrl = env.VITE_LAMBDA_URL ?? "mock";
      const base = server.config.base ?? "/";

      server.middlewares.use(async (req, res, next) => {
        const origin = req.headers.origin;
        const url = req.url ?? "";

        if (matchesDevProxyPath(url, base, "proxy-lambda")) {
          if (req.method === "OPTIONS") {
            res.writeHead(204, corsHeaders(origin));
            res.end();
            return;
          }
          if (req.method === "POST") {
            const body = await readBody(req);
            if (usesMockLambda(lambdaUrl)) {
              await handleMockLambda(body, res, origin);
              return;
            }
            forwardToLambda(body, lambdaUrl, res, origin, (err) => {
              const reason =
                err.message ||
                `Could not connect to ${lambdaUrl}. Using built-in mock processor instead.`;
              void handleMockLambda(body, res, origin, { fallbackReason: reason });
            });
            return;
          }
        }

        if (matchesDevProxyPath(url, base, "proxy-s3-upload")) {
          if (req.method === "OPTIONS") {
            res.writeHead(204, corsHeaders(origin));
            res.end();
            return;
          }
          if (req.method === "PUT") {
            const uploadUrl = req.headers["x-s3-upload-url"];
            if (!uploadUrl || typeof uploadUrl !== "string") {
              writeJson(res, 400, { error: { message: "Missing X-S3-Upload-Url header" } }, origin);
              return;
            }
            if (!isAllowedS3Url(uploadUrl)) {
              writeJson(res, 400, { error: { message: "Invalid S3 upload URL" } }, origin);
              return;
            }
            const target = new URL(uploadUrl);
            const headers: Record<string, string> = {
              "Content-Type":
                (req.headers["content-type"] as string) ||
                "application/vnd.android.package-archive",
            };
            if (req.headers["content-length"]) {
              headers["Content-Length"] = req.headers["content-length"] as string;
            }
            const s3Req = https.request(
              {
                hostname: target.hostname,
                path: target.pathname + target.search,
                method: "PUT",
                headers,
              },
              (s3Res) => {
                const chunks: Buffer[] = [];
                s3Res.on("data", (c) => chunks.push(c));
                s3Res.on("end", () => {
                  const raw = Buffer.concat(chunks).toString("utf8");
                  const ok = (s3Res.statusCode ?? 500) >= 200 && (s3Res.statusCode ?? 500) < 300;
                  writeJson(
                    res,
                    ok ? 200 : (s3Res.statusCode ?? 502),
                    {
                      status: s3Res.statusCode,
                      ok,
                      data: raw ? { _raw: raw } : null,
                    },
                    origin,
                  );
                });
              },
            );
            s3Req.on("error", (err) => {
              writeJson(
                res,
                502,
                { error: { message: `S3 proxy error: ${err.message || "network error"}` } },
                origin,
              );
            });
            req.pipe(s3Req);
            return;
          }
        }

        next();
      });
    },
  };
}
