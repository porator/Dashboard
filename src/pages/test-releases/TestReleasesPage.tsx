import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { fetchTestReleases } from "../../lib/api";
import { CirclePlusIcon } from "../../components/icons";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { Button } from "../../components/ui/button";
import { CreateTestReleaseDialog } from "./CreateTestReleaseDialog";
import { RELEASE_STATUS_TONES, type TestRelease } from "./test-releases-data";

const PAGE_SIZE = 20;

const COLUMNS = [
  "Release Name",
  "Version Code",
  "Version Name",
  "Status",
  "Testers",
  "Created At",
] as const;

export function TestReleasesPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState<TestRelease[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });

  const loadReleases = useCallback(async (pageIndex: number) => {
    setLoading(true);
    try {
      const { items, pagination: pag } = await fetchTestReleases({
        page: pageIndex + 1,
        limit: PAGE_SIZE,
      });
      setReleases(items);
      setPagination(pag);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load test releases");
      setReleases([]);
      setPagination({
        page: 1,
        limit: PAGE_SIZE,
        totalItems: 0,
        totalPages: 1,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReleases(page);
  }, [page, loadReleases]);

  function changePage(delta: number) {
    const totalPages = Math.max(1, pagination.totalPages);
    const next = page + delta;
    if (next < 0 || next >= totalPages) return;
    setPage(next);
  }

  const openDetails = (id: string) => navigate(`/app-direct/test-releases/${id}`);
  const showEmptyState = !loading && releases.length === 0;
  const currentPage = pagination.page;
  const totalPages = Math.max(1, pagination.totalPages);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Test Releases" },
        ]}
      />

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Test Releases</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage staged releases for internal testers.
          </p>
        </div>
        <CreateTestReleaseDialog
          onCreated={() => void loadReleases(page)}
          trigger={
            <button
              type="button"
              className="flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800"
            >
              <CirclePlusIcon aria-hidden className="h-4 w-4" />
              Create Test Release
            </button>
          }
        />
      </div>

      <hr className="mt-5 border-zinc-200" />

      <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-[10px] border border-zinc-200 bg-white px-4 md:px-6">
        {showEmptyState ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
            <p className="text-base font-semibold text-zinc-900">No test releases yet.</p>
            <CreateTestReleaseDialog
              onCreated={() => void loadReleases(page)}
              trigger={
                <button
                  type="button"
                  className="mt-3 flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800"
                >
                  <CirclePlusIcon aria-hidden className="h-4 w-4" />
                  Create Test Release
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden min-h-0 flex-1 overflow-auto md:block">
              <table className="w-full min-w-[800px] border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr>
                    {COLUMNS.map((col) => (
                      <th
                        key={col}
                        scope="col"
                        className="h-12 border-b border-zinc-200 px-4 text-left align-middle text-[11px] font-medium tracking-wide text-zinc-500 uppercase"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <SkeletonRows />
                  ) : (
                    releases.map((release) => (
                      <tr
                        key={release.id}
                        onClick={() => openDetails(release.id)}
                        className="cursor-pointer transition-colors duration-100 hover:bg-zinc-50"
                      >
                        <td className="h-[52px] max-w-[240px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                          {release.name}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                          {release.versionCode}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 text-zinc-900">
                          {release.versionName}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4">
                          <Chip
                            label={release.status}
                            tone={RELEASE_STATUS_TONES[release.status]}
                          />
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 text-zinc-900">
                          {release.testerCount}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                          {release.createdAt}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto py-4 md:hidden">
              {loading ? (
                <SkeletonCards />
              ) : (
                releases.map((release) => (
                  <div
                    key={release.id}
                    onClick={() => openDetails(release.id)}
                    className="cursor-pointer rounded-[10px] border border-zinc-200 bg-white p-4 transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <p className="text-sm font-medium text-zinc-900">{release.name}</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      {release.versionCode} · {release.versionName} · {release.createdAt}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Chip label={release.status} tone={RELEASE_STATUS_TONES[release.status]} />
                      <span className="text-sm text-zinc-500">{release.testerCount} testers</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {!loading && releases.length > 0 && (
              <nav
                aria-label="Pagination"
                className="flex shrink-0 items-center justify-between border-t border-zinc-200 py-3"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => changePage(-1)}
                >
                  Prev
                </Button>
                <span aria-live="polite" className="text-sm text-zinc-500">
                  Page {currentPage} of {totalPages} · {pagination.totalItems} test releases
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => changePage(1)}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 6 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 3 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="rounded-[10px] border border-zinc-200 p-4">
          <div className="h-4 w-40 animate-pulse rounded bg-zinc-100" />
          <div className="mt-2 h-4 w-24 animate-pulse rounded bg-zinc-100" />
          <div className="mt-3 h-6 w-32 animate-pulse rounded-full bg-zinc-100" />
        </div>
      ))}
    </>
  );
}
