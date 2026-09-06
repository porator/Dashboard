import { requirePublisherId } from "./config";
import { apiDelete, apiJson } from "./client";
import { mapApiTester, type ApiTesterItem } from "./mappers";

export interface PaginatedTesters {
  items: ReturnType<typeof mapApiTester>[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export async function fetchTesters(options: {
  page?: number;
  limit?: number;
  search?: string;
} = {}): Promise<PaginatedTesters> {
  const publisherId = requirePublisherId();
  const data = await apiJson<{ items: ApiTesterItem[]; pagination: PaginatedTesters["pagination"] }>(
    "GET",
    "/app-direct/testers",
    {
      query: {
        publisherId,
        page: options.page ?? 1,
        limit: options.limit ?? 100,
        ...(options.search ? { search: options.search } : {}),
      },
    },
  );
  return {
    items: (data.items ?? []).map(mapApiTester),
    pagination: data.pagination,
  };
}

export async function addTester(customerId: string): Promise<void> {
  await apiJson("POST", "/app-direct/add-tester", {
    body: {
      publisherId: requirePublisherId(),
      customerId,
    },
  });
}

export async function removeTester(customerId: string): Promise<void> {
  await apiDelete(`/app-direct/testers/${encodeURIComponent(customerId)}`, {
    body: { publisherId: requirePublisherId() },
  });
}

export async function fetchActiveTesters(): Promise<ReturnType<typeof mapApiTester>[]> {
  const { items } = await fetchTesters({ page: 1, limit: 100 });
  return items.filter((t) => t.active);
}
