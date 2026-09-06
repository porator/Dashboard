import { apiConfig, requirePublisherId } from "./config";
import { apiJson } from "./client";
import {
  mapApiPublicRelease,
  type ApiBuildItem,
  type ApiPublicReleaseItem,
} from "./mappers";

export interface PaginatedPublicReleases {
  items: ReturnType<typeof mapApiPublicRelease>[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

function countriesByBuildId(items: ApiBuildItem[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const build of items) {
    const id = build._id ?? build.buildId;
    const countries = build.publicRelease?.countries;
    if (id && countries?.length) {
      map.set(id, countries);
    }
  }
  return map;
}

function enrichPublicReleaseItem(
  item: ApiPublicReleaseItem,
  buildCountries: Map<string, string[]>,
): ApiPublicReleaseItem {
  if (item.countries?.length || item.publicRelease?.countries?.length) {
    return item;
  }
  const countries = buildCountries.get(item.id);
  return countries?.length ? { ...item, countries } : item;
}

export async function fetchPublicReleases(options: {
  page?: number;
  limit?: number;
} = {}): Promise<PaginatedPublicReleases> {
  const publisherId = requirePublisherId();
  const query = {
    publisherId,
    page: options.page ?? 1,
    limit: options.limit ?? 100,
  };
  const [data, buildsData] = await Promise.all([
    apiJson<{
      items: ApiPublicReleaseItem[];
      pagination: PaginatedPublicReleases["pagination"];
    }>("GET", "/app-direct/public-releases", { query }),
    apiJson<{ items: ApiBuildItem[] }>("GET", "/app-direct/builds", {
      query: {
        ...query,
        sortBy: "createdAt",
        sortOrder: "desc" as const,
      },
    }),
  ]);
  const buildCountries = countriesByBuildId(buildsData.items ?? []);
  return {
    items: (data.items ?? []).map((item) =>
      mapApiPublicRelease(enrichPublicReleaseItem(item, buildCountries)),
    ),
    pagination: data.pagination,
  };
}

export async function createPublicRelease(body: {
  name: string;
  versionCode: number;
  /** Required today; optional on the server after a pending API change. Defaults to SUGGESTED. */
  updateType?: "SUGGESTED" | "FORCED";
  distribution: "GLOBAL" | "SELECTIVE";
  countries?: string[];
}): Promise<ReturnType<typeof mapApiPublicRelease>> {
  const requestBody: Record<string, unknown> = {
    publisherId: requirePublisherId(),
    platform: apiConfig.platform,
    name: body.name,
    versionCode: body.versionCode,
    updateType: body.updateType ?? "SUGGESTED",
    distribution: body.distribution,
  };
  if (body.distribution === "SELECTIVE") {
    requestBody.countries = body.countries ?? [];
  }
  const data = await apiJson<ApiPublicReleaseItem>("POST", "/app-direct/public-releases", {
    body: requestBody,
  });
  return mapApiPublicRelease(data);
}

export type PublicReleaseEditRequest =
  | { updateType: "FORCED" }
  | { countries: string[] }
  | { countries: []; expandToGlobal: false };

export interface ApiPublicReleaseUpdateResponse {
  id: string;
  updateType?: string;
  countries?: string[];
  status?: string;
}

export function buildPublicReleaseEditRequests(input: {
  escalatesToForced: boolean;
  expandToGlobal: boolean;
  addedCountryCodes: string[];
  existingCountryCodes: string[];
}): PublicReleaseEditRequest[] {
  const requests: PublicReleaseEditRequest[] = [];
  if (input.escalatesToForced) {
    requests.push({ updateType: "FORCED" });
  }
  if (input.expandToGlobal) {
    requests.push({ countries: [], expandToGlobal: false });
  } else if (input.addedCountryCodes.length > 0) {
    requests.push({
      countries: [...input.existingCountryCodes, ...input.addedCountryCodes],
    });
  }
  return requests;
}

export async function updatePublicRelease(
  id: string,
  body: PublicReleaseEditRequest,
): Promise<ApiPublicReleaseUpdateResponse> {
  const publisherId = requirePublisherId();
  return apiJson<ApiPublicReleaseUpdateResponse>(
    "PUT",
    `/app-direct/public-releases/${encodeURIComponent(id)}`,
    {
      query: { publisherId },
      body,
    },
  );
}

export async function applyPublicReleaseEdits(
  id: string,
  requests: PublicReleaseEditRequest[],
): Promise<void> {
  for (const body of requests) {
    await updatePublicRelease(id, body);
  }
}
