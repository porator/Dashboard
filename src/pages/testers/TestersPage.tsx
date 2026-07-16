import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CirclePlusIcon } from "../../components/icons";
import { AddTesterDialog } from "./AddTesterDialog";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { KebabMenu } from "../../components/ui/KebabMenu";
import {
  MOCK_TESTERS,
  TESTER_STATUS_TONES,
  type Tester,
} from "./testers-data";

const COLUMNS = ["Customer ID", "Current Version", "Status", "Added"] as const;

export function TestersPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [testers, setTesters] = useState<Tester[]>([]);

  // Mock fetch; replace with the API call.
  useEffect(() => {
    const timer = setTimeout(() => {
      setTesters(MOCK_TESTERS);
      setLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  function handleAdded(customerId: string) {
    const newTester: Tester = {
      customerId,
      currentVersion: "—",
      status: "Update Pending",
      added: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    };
    setTesters((prev) => [newTester, ...prev]);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return testers;
    return testers.filter((t) =>
      [t.customerId, t.currentVersion].some((field) =>
        field.toLowerCase().includes(q),
      ),
    );
  }, [testers, query]);

  return (
    <div className="flex h-[calc(100vh-20px)] max-w-[1192px] flex-col p-6 pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Testers" },
        ]}
      />

      {/* Title + primary action */}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Testers</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage your global testing audience.
          </p>
        </div>
        <AddTesterDialog
          existingIds={testers.map((t) => t.customerId)}
          onAdded={handleAdded}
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

      {/* Search */}
      <div className="mt-5">
        <input
          type="search"
          aria-label="Search testers"
          placeholder="Search by customer ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-[30px] w-full rounded-[6px] border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-700/30 focus:outline-none sm:w-[254px]"
        />
      </div>

      {/* Table card */}
      <div className="mt-4 min-h-0 flex-1 rounded-[10px] border border-zinc-200 bg-white p-6 pt-0">
        <div className="h-full overflow-auto">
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
                <th scope="col" className="h-12 w-[52px] border-b border-zinc-200 px-4">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center">
                    <p className="text-sm font-medium text-zinc-900">No testers found</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      Try adjusting your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((tester) => (
                  <tr
                    key={tester.customerId}
                    className="transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {tester.customerId}
                    </td>
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {tester.currentVersion}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4">
                      <Chip
                        label={tester.status}
                        tone={TESTER_STATUS_TONES[tester.status]}
                      />
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                      {tester.added}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-2">
                      <KebabMenu
                        label={`Actions for tester ${tester.customerId}`}
                        items={[
                          { label: "View details", onSelect: () => {} },
                          { label: "Send update reminder", onSelect: () => {} },
                          { label: "Remove tester", onSelect: () => {} },
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/** Skeleton rows with the same cell heights so the layout never shifts. */
function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 5 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 4 ? "w-4" : col === 2 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
