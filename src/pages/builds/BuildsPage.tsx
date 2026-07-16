import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { FilterSelect } from "../../components/ui/FilterSelect";
import { KebabMenu } from "../../components/ui/KebabMenu";
import { CirclePlusIcon } from "../../components/icons";
import {
  BUILD_STATUSES,
  MOCK_BUILDS,
  STATUS_TONES,
  type Build,
} from "./builds-data";
import { UploadBuildDialog } from "./UploadBuildDialog";
import type { UploadBuildValues } from "./upload-build-schema";

const ALL_STATUSES = "all";

const STATUS_OPTIONS = [
  { value: ALL_STATUSES, label: "All statuses" },
  ...BUILD_STATUSES.map((s) => ({ value: s, label: s })),
];

const COLUMNS = [
  "Version Code",
  "Version Name",
  "Status",
  "Date Created",
  "Installs",
] as const;

export function BuildsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>(ALL_STATUSES);
  const [loading, setLoading] = useState(true);
  const [builds, setBuilds] = useState<Build[]>([]);

  // Mock fetch; replace with the API call (server-side filtering/pagination
  // slots in here without touching the UI below).
  useEffect(() => {
    const timer = setTimeout(() => {
      setBuilds(MOCK_BUILDS);
      setLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  function handleUploaded(values: UploadBuildValues) {
    const newBuild: Build = {
      buildId: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
      versionCode: `#${values.versionCode}`,
      versionName: values.versionName,
      status: "Pending Review",
      dateCreated: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      installs: 0,
    };
    setBuilds((prev) => [newBuild, ...prev]);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return builds.filter((b) => {
      if (status !== ALL_STATUSES && b.status !== status) return false;
      if (!q) return true;
      return [b.versionCode, b.versionName, b.buildId]
        .some((field) => field.toLowerCase().includes(q));
    });
  }, [builds, query, status]);

  return (
    <div className="flex h-[calc(100vh-20px)] max-w-[1192px] flex-col p-6 pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Builds" },
        ]}
      />

      {/* Title + primary action */}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Builds</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage APK versions uploaded to App Direct.
          </p>
        </div>
        <UploadBuildDialog
          onUploaded={handleUploaded}
          trigger={
            <button
              type="button"
              className="flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800"
            >
              <CirclePlusIcon aria-hidden className="h-4 w-4" />
              Create New Build
            </button>
          }
        />
      </div>

      {/* Search + status filter (stack below tablet) */}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          aria-label="Search builds"
          placeholder="Search by version name or code"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-[30px] w-full rounded-[6px] border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-700/30 focus:outline-none sm:w-[254px]"
        />
        <FilterSelect
          label="Filter by status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />
      </div>

      {/* Table card */}
      <div className="mt-4 min-h-0 flex-1 rounded-[10px] border border-zinc-200 bg-white p-6 pt-0">
        <div className="h-full overflow-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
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
                    <p className="text-sm font-medium text-zinc-900">No builds found</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      Try adjusting your search or status filter.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((build) => (
                  <tr
                    key={build.buildId}
                    onClick={() => navigate(`/app-direct/builds/${build.buildId}`)}
                    className="cursor-pointer transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {build.versionCode}
                    </td>
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {build.versionName}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4">
                      <Chip label={build.status} tone={STATUS_TONES[build.status]} />
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                      {build.dateCreated}
                    </td>
                    <td
                      className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900"
                      title={build.buildId}
                    >
                      {build.installs.toLocaleString("en-US")}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-2">
                      <KebabMenu
                        label={`Actions for build ${build.versionCode}`}
                        items={[
                          {
                            label: "View details",
                            onSelect: () =>
                              navigate(`/app-direct/builds/${build.buildId}`),
                          },
                          { label: "Download build", onSelect: () => {} },
                          { label: "Deactivate", onSelect: () => {} },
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
          {Array.from({ length: 6 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 5 ? "w-4" : col === 2 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
