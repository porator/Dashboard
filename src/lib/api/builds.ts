import { apiConfig, requirePublisherId } from "./config";
import { apiJson } from "./client";
import { mapApiBuild, mapApiBuildDetail, type ApiBuildItem } from "./mappers";
import type { BuildDetail } from "../../pages/builds/builds-data";
import { triggerLambdaProcessing, type LambdaProcessingResult } from "./processing";

export interface PaginatedBuilds {
  items: ReturnType<typeof mapApiBuild>[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export async function fetchBuilds(options: {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
} = {}): Promise<PaginatedBuilds> {
  const publisherId = requirePublisherId();
  const data = await apiJson<{ items: ApiBuildItem[]; pagination: PaginatedBuilds["pagination"] }>(
    "GET",
    "/app-direct/builds",
    {
      query: {
        publisherId,
        page: options.page ?? 1,
        limit: options.limit ?? 100,
        sortBy: options.sortBy ?? "createdAt",
        sortOrder: options.sortOrder ?? "desc",
      },
    },
  );
  return {
    items: (data.items ?? []).map(mapApiBuild),
    pagination: data.pagination,
  };
}

export async function fetchBuildDetail(buildId: string): Promise<BuildDetail | null> {
  const publisherId = requirePublisherId();
  let page = 1;
  const limit = 100;

  while (page <= 10) {
    const data = await apiJson<{ items: ApiBuildItem[]; pagination: PaginatedBuilds["pagination"] }>(
      "GET",
      "/app-direct/builds",
      {
        query: {
          publisherId,
          page,
          limit,
          sortBy: "createdAt",
          sortOrder: "desc",
        },
      },
    );
    const item = (data.items ?? []).find((b) => (b._id ?? b.buildId) === buildId);
    if (item) return mapApiBuildDetail(item);
    const totalPages = data.pagination?.totalPages ?? page;
    if (page >= totalPages) break;
    page += 1;
  }

  return null;
}

export async function approveBuild(buildId: string): Promise<void> {
  await apiJson("PUT", "/app-direct/builds/approve", {
    body: {
      buildId,
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
    },
  });
}

export async function deactivateBuild(
  buildId: string,
  currentStatus: string,
): Promise<void> {
  await apiJson("PUT", `/app-direct/builds/${encodeURIComponent(buildId)}/deactivate`, {
    query: {
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
    },
    body: { currentStatus },
  });
}

export async function getDownloadUrl(buildId: string): Promise<string> {
  const data = await apiJson<{ downloadUrl: string }>(
    "GET",
    `/app-direct/builds/${encodeURIComponent(buildId)}/download-url`,
    {
      query: {
        publisherId: requirePublisherId(),
        platform: apiConfig.platform,
      },
    },
  );
  if (!data.downloadUrl) throw new Error("No download URL returned");
  return data.downloadUrl;
}

export async function createNewBuild(options: {
  applicationId: string;
  versionCode: number;
  changelog?: string;
}): Promise<{ buildId: string; uploadUrl: string }> {
  return apiJson("PUT", "/app-direct/new-build", {
    body: {
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
      applicationId: options.applicationId,
      versionCode: options.versionCode,
      changelog: options.changelog ?? "",
    },
  });
}

export async function completeUpload(buildId: string): Promise<void> {
  await apiJson("POST", "/app-direct/upload-complete", {
    body: {
      buildId,
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
    },
  });
}

export async function downloadBuild(buildId: string): Promise<void> {
  const url = await getDownloadUrl(buildId);
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Dev/testing utility: manually runs the aapt2/signing metadata extraction for
 * a build stuck in `processing` / `pending_extraction`, in place of waiting for
 * the async SQS → Lambda → webhook chain. See `triggerLambdaProcessing`.
 */
export async function triggerBuildProcessing(buildId: string): Promise<LambdaProcessingResult> {
  const downloadUrl = await getDownloadUrl(buildId);
  return triggerLambdaProcessing(buildId, downloadUrl);
}
