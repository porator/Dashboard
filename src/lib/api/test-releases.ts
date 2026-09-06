import { apiConfig, requirePublisherId } from "./config";
import { apiDelete, apiJson } from "./client";
import { mapApiTestRelease, type ApiTestReleaseItem } from "./mappers";

export interface PaginatedTestReleases {
  items: ReturnType<typeof mapApiTestRelease>[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export async function fetchTestReleases(options: {
  page?: number;
  limit?: number;
} = {}): Promise<PaginatedTestReleases> {
  const publisherId = requirePublisherId();
  const data = await apiJson<{
    items: ApiTestReleaseItem[];
    pagination: PaginatedTestReleases["pagination"];
  }>("GET", "/app-direct/test-releases", {
    query: {
      publisherId,
      platform: apiConfig.platform,
      page: options.page ?? 1,
      limit: options.limit ?? 20,
    },
  });
  return {
    items: (data.items ?? []).map(mapApiTestRelease),
    pagination: data.pagination,
  };
}

export async function fetchTestReleaseDetail(versionCode: number): Promise<ReturnType<typeof mapApiTestRelease>> {
  const data = await apiJson<ApiTestReleaseItem>(
    "GET",
    `/app-direct/test-releases/${encodeURIComponent(String(versionCode))}`,
    { query: { publisherId: requirePublisherId(), platform: apiConfig.platform } },
  );
  return mapApiTestRelease(data);
}

export async function createTestRelease(body: {
  buildId: string;
  name: string;
  versionCode: number;
  testerIds: string[];
}): Promise<ReturnType<typeof mapApiTestRelease>> {
  const data = await apiJson<ApiTestReleaseItem>("POST", "/app-direct/test-releases", {
    body: {
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
      buildId: body.buildId,
      name: body.name,
      versionCode: body.versionCode,
      testerIds: body.testerIds,
    },
  });
  return mapApiTestRelease(data);
}

export async function addTestersToRelease(
  versionCode: number,
  testerIds: string[],
): Promise<void> {
  await apiJson("POST", `/app-direct/test-releases/${encodeURIComponent(String(versionCode))}/testers`, {
    body: {
      publisherId: requirePublisherId(),
      platform: apiConfig.platform,
      testerIds,
    },
  });
}

export async function removeTesterFromRelease(
  versionCode: number,
  customerId: string,
): Promise<void> {
  await apiDelete(
    `/app-direct/test-releases/${encodeURIComponent(String(versionCode))}/testers/${encodeURIComponent(customerId)}`,
    { query: { publisherId: requirePublisherId(), platform: apiConfig.platform } },
  );
}

export async function markTestReleaseFailed(versionCode: number): Promise<void> {
  await apiJson("PUT", `/app-direct/test-releases/${encodeURIComponent(String(versionCode))}/fail`, {
    query: { publisherId: requirePublisherId(), platform: apiConfig.platform },
  });
}
