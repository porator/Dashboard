import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { fetchTesters, removeTester } from "../../lib/api";
import { CirclePlusIcon } from "../../components/icons";
import { AddTesterDialog } from "./AddTesterDialog";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import { FormMessage } from "../../components/ui/form";
import type { Tester } from "./testers-data";

const PAGE_SIZE = 10;

const COLUMNS = ["Customer ID", "Current Version", "Added Date"] as const;

export function TestersPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [testers, setTesters] = useState<Tester[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadTesters = useCallback(async (search: string, pageIndex: number) => {
    setLoading(true);
    try {
      const { items, pagination: pag } = await fetchTesters({
        page: pageIndex + 1,
        limit: PAGE_SIZE,
        search: search.trim() || undefined,
      });
      setTesters(items);
      setPagination(pag);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load testers");
      setTesters([]);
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
    void loadTesters(query, page);
  }, [query, page, loadTesters]);

  function handleSearchChange(value: string) {
    setQuery(value);
    setPage(0);
  }

  function changePage(delta: number) {
    const totalPages = Math.max(1, pagination.totalPages);
    const next = page + delta;
    if (next < 0 || next >= totalPages) return;
    setPage(next);
  }

  function openRemoveModal(customerId: string) {
    setRemoveTarget(customerId);
    setRemoveError(null);
  }

  function closeRemoveModal() {
    setRemoveTarget(null);
    setRemoveError(null);
  }

  async function handleRemoveConfirm() {
    if (!removeTarget || actionLoading) return;
    setActionLoading(true);
    setRemoveError(null);
    try {
      await removeTester(removeTarget);
      toast.success("Tester removed");
      closeRemoveModal();
      await loadTesters(query, page);
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Failed to remove tester");
    } finally {
      setActionLoading(false);
    }
  }

  const currentPage = pagination.page ?? page + 1;
  const totalPages = Math.max(1, pagination.totalPages);
  const totalItems = pagination.totalItems ?? testers.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Testers" },
        ]}
      />

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Testers</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage your global testing audience.
          </p>
        </div>
        <AddTesterDialog
          onAdded={() => void loadTesters(query, page)}
          trigger={
            <button
              type="button"
              className="flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800"
            >
              <CirclePlusIcon aria-hidden className="h-4 w-4" />
              Add Tester
            </button>
          }
        />
      </div>

      <div className="mt-5">
        <input
          type="search"
          aria-label="Search testers"
          placeholder="Search by Customer ID..."
          value={query}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="h-[30px] w-full rounded-[6px] border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-700/30 focus:outline-none sm:w-[260px]"
        />
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-[10px] border border-zinc-200 bg-white p-4 pt-0 md:p-6">
        <div className="hidden min-h-0 flex-1 overflow-auto md:block">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                {COLUMNS.map((col) => (
                  <th
                    key={col}
                    scope="col"
                    className="h-12 border-b border-zinc-200 px-4 text-left align-middle font-medium text-zinc-500"
                  >
                    {col}
                  </th>
                ))}
                <th scope="col" className="h-12 border-b border-zinc-200 px-4 text-left font-medium text-zinc-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : testers.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-sm text-zinc-500">
                    No testers found.
                  </td>
                </tr>
              ) : (
                testers.map((tester) => (
                  <tr
                    key={tester.customerId}
                    className="transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {tester.customerId}
                    </td>
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {tester.currentVersion.trim() || "--"}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                      {tester.added}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openRemoveModal(tester.customerId)}
                      >
                        Remove Tester
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 py-4 md:hidden">
          {loading ? (
            <SkeletonCards />
          ) : testers.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500">No testers found.</div>
          ) : (
            testers.map((tester) => (
              <div
                key={tester.customerId}
                className="rounded-[10px] border border-zinc-200 p-4"
              >
                <p className="text-sm font-medium text-zinc-900">{tester.customerId}</p>
                <p className="mt-1 text-sm text-zinc-500">
                  Version {tester.currentVersion.trim() || "--"} · Added {tester.added}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => openRemoveModal(tester.customerId)}
                >
                  Remove Tester
                </Button>
              </div>
            ))
          )}
        </div>

        {!loading && (
          <nav
            aria-label="Testers pagination"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-200 py-3 text-sm text-zinc-500"
          >
            <span aria-live="polite">
              Page {currentPage} of {totalPages} · {totalItems} testers
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => changePage(-1)}
            >
              Prev
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => changePage(1)}
            >
              Next
            </Button>
          </nav>
        )}
      </div>

      <Dialog open={removeTarget != null} onOpenChange={(open) => !open && closeRemoveModal()}>
        <DialogContent size="sm" closeLabel="Close remove tester confirmation">
          <DialogHeader>
            <DialogTitle>Remove Tester</DialogTitle>
            <DialogDescription>
              Permanently remove tester <strong>{removeTarget}</strong> from the pool.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <FormMessage>{removeError}</FormMessage>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={actionLoading}>Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={actionLoading}
              onClick={() => void handleRemoveConfirm()}
            >
              Remove Tester
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="rounded-[10px] border border-zinc-200 p-4">
          <div className="h-4 w-40 animate-pulse rounded bg-zinc-100" />
          <div className="mt-2 h-4 w-32 animate-pulse rounded bg-zinc-100" />
        </div>
      ))}
    </>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 4 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 3 ? "w-20" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
