import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpDownIcon,
  BadgeCheckIcon,
  CirclePlusIcon,
  FlaskIcon,
  GlobeIcon,
  PencilIcon,
  SquareTerminalIcon,
  UsersIcon,
} from "../../components/icons";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { Button } from "../../components/ui/button";
import { MOCK_BUILDS } from "../builds/builds-data";
import { CreateTestReleaseDialog } from "./CreateTestReleaseDialog";
import type { CreateTestReleaseValues } from "./create-test-release-schema";
import {
  MOCK_TEST_RELEASES,
  RELEASE_STATUS_TONES,
  createdSortValue,
  type Distribution,
  type TestRelease,
} from "./test-releases-data";

const PAGE_SIZE = 10;

const DISTRIBUTION_ICONS: Record<Distribution, React.ReactNode> = {
  Internal: <SquareTerminalIcon aria-hidden className="h-3.5 w-3.5" />,
  QA: <FlaskIcon aria-hidden className="h-3.5 w-3.5" />,
  Beta: <BadgeCheckIcon aria-hidden className="h-3.5 w-3.5" />,
  "Selected Testers": <UsersIcon aria-hidden className="h-3.5 w-3.5" />,
  "All Testers": <GlobeIcon aria-hidden className="h-3.5 w-3.5" />,
};

type SortKey = "name" | "version" | "created";

const SORTABLE: Record<SortKey, (r: TestRelease) => string | number> = {
  name: (r) => r.name.toLowerCase(),
  version: (r) => Number(r.build.replace("#", "")),
  created: (r) => createdSortValue(r.created),
};

const COLUMNS: Array<{ label: string; sortKey?: SortKey }> = [
  { label: "Release Name", sortKey: "name" },
  { label: "Version", sortKey: "version" },
  { label: "Distribution" },
  { label: "Update Type" },
  { label: "Status" },
  { label: "Created", sortKey: "created" },
];

export function TestReleasesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState<TestRelease[]>([]);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "created", dir: -1 });
  const [page, setPage] = useState(1);

  // Mock fetch; replace with the API call.
  useEffect(() => {
    const timer = setTimeout(() => {
      setReleases(MOCK_TEST_RELEASES);
      setLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? releases.filter((r) =>
          [r.name, r.version, r.build, r.distribution, r.status].some((f) =>
            f.toLowerCase().includes(q),
          ),
        )
      : releases;
    const value = SORTABLE[sort.key];
    return [...matched].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });
  }, [releases, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function toggleSort(key: SortKey) {
    setPage(1);
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }

  const openDetails = (id: string) => navigate(`/app-direct/test-releases/${id}`);
  const openEdit = (id: string) => navigate(`/app-direct/test-releases/${id}/edit`);

  /** Prepend the created release; swap for the create API + refetch. */
  function handleCreated(values: CreateTestReleaseValues) {
    const build = MOCK_BUILDS.find((b) => b.buildId === values.buildId);
    const now = new Date();
    const created = [
      String(now.getDate()).padStart(2, "0"),
      String(now.getMonth() + 1).padStart(2, "0"),
      now.getFullYear(),
    ].join("/");
    setReleases((prev) => [
      {
        id: `rel_${now.getTime()}`,
        name: values.name,
        version: build?.versionName ?? "",
        build: build?.versionCode ?? "",
        distribution: "Selected Testers",
        updateType: "Suggested",
        status: "Active",
        created,
      },
      ...prev,
    ]);
  }

  const showEmptyState = !loading && releases.length === 0;
  const noSearchMatches = !loading && releases.length > 0 && filtered.length === 0;

  return (
    <div className="flex h-[calc(100vh-20px)] max-w-[1192px] flex-col p-6 pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Test Releases" },
        ]}
      />

      {/* Header: title + description + primary action */}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Test Releases</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage staged releases for internal testers.
          </p>
        </div>
        <CreateTestReleaseDialog
          onCreated={handleCreated}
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

      {/* Divider */}
      <hr className="mt-5 border-zinc-200" />

      {/* Search */}
      <div className="mt-4">
        <input
          type="search"
          aria-label="Search test releases"
          placeholder="Search releases..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          className="h-[30px] w-full rounded-[6px] border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:ring-2 focus:ring-ring/30 focus:outline-none sm:w-[254px]"
        />
      </div>

      {/* Card */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-[10px] border border-zinc-200 bg-white px-6">
        {showEmptyState ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
            <p className="text-base font-semibold text-zinc-900">No test releases yet</p>
            <p className="text-sm text-zinc-500">
              Create your first staged rollout for internal testers.
            </p>
            <CreateTestReleaseDialog
              onCreated={handleCreated}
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
            {/* Desktop / tablet table */}
            <div className="hidden min-h-0 flex-1 overflow-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr>
                    {COLUMNS.map((col) => (
                      <th
                        key={col.label}
                        scope="col"
                        aria-sort={
                          col.sortKey && sort.key === col.sortKey
                            ? sort.dir === 1
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                        className="h-12 border-b border-zinc-200 px-4 text-left align-middle font-medium text-zinc-500"
                      >
                        {col.sortKey ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.sortKey!)}
                            className={`flex items-center gap-1.5 rounded-[4px] transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none ${
                              sort.key === col.sortKey ? "text-zinc-900" : ""
                            }`}
                          >
                            {col.label}
                            <ArrowUpDownIcon aria-hidden className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          col.label
                        )}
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
                  ) : noSearchMatches ? (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center">
                        <p className="text-sm font-medium text-zinc-900">No releases found</p>
                        <p className="mt-1 text-sm text-zinc-500">Try adjusting your search.</p>
                      </td>
                    </tr>
                  ) : (
                    paged.map((release) => (
                      <tr
                        key={release.id}
                        onClick={() => openDetails(release.id)}
                        className="cursor-pointer transition-colors duration-100 hover:bg-zinc-50"
                      >
                        <td className="h-[52px] max-w-[240px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                          {release.name}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap">
                          <span className="text-zinc-900">{release.version}</span>{" "}
                          <span className="text-zinc-500">{release.build}</span>
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4">
                          <DistributionBadge distribution={release.distribution} />
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 text-zinc-900">
                          {release.updateType}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4">
                          <Chip
                            label={release.status}
                            tone={RELEASE_STATUS_TONES[release.status]}
                          />
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                          {release.created}
                        </td>
                        <td className="h-[52px] border-b border-zinc-200 px-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${release.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(release.id);
                            }}
                          >
                            <PencilIcon aria-hidden className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile: rows as cards */}
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto py-4 md:hidden">
              {loading ? (
                <SkeletonCards />
              ) : noSearchMatches ? (
                <div className="py-16 text-center">
                  <p className="text-sm font-medium text-zinc-900">No releases found</p>
                  <p className="mt-1 text-sm text-zinc-500">Try adjusting your search.</p>
                </div>
              ) : (
                paged.map((release) => (
                  <div
                    key={release.id}
                    onClick={() => openDetails(release.id)}
                    className="cursor-pointer rounded-[10px] border border-zinc-200 bg-white p-4 transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <p className="text-sm font-medium text-zinc-900">{release.name}</p>
                    <p className="mt-1 text-sm">
                      <span className="text-zinc-900">{release.version}</span>{" "}
                      <span className="text-zinc-500">{release.build}</span>
                      <span className="text-zinc-500"> · {release.updateType}</span>
                      <span className="text-zinc-500"> · {release.created}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <DistributionBadge distribution={release.distribution} />
                      <Chip label={release.status} tone={RELEASE_STATUS_TONES[release.status]} />
                    </div>
                    <div className="mt-3 flex justify-end border-t border-zinc-200 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${release.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(release.id);
                        }}
                      >
                        <PencilIcon aria-hidden className="h-4 w-4" />
                        Edit
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {!loading && filtered.length > 0 && (
              <nav
                aria-label="Pagination"
                className="flex shrink-0 items-center justify-between border-t border-zinc-200 py-3"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </Button>
                <span aria-live="polite" className="text-sm text-zinc-500">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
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

/** Outline Badge with distribution icon (Chip outline tone + Icon). */
function DistributionBadge({ distribution }: { distribution: Distribution }) {
  return (
    <Chip
      label={
        <>
          {DISTRIBUTION_ICONS[distribution]}
          {distribution}
        </>
      }
      tone="border border-zinc-200 bg-white text-zinc-700"
    />
  );
}

/** Skeleton rows with the same cell heights so the layout never shifts. */
function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 7 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 6 ? "w-4" : col === 2 || col === 4 ? "w-20 rounded-full" : "w-24"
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
