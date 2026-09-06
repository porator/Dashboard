import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ApiError,
  approveBuild,
  deactivateBuild,
  DEACTIVATE_ALLOWED_API_STATUSES,
  downloadBuild,
  fetchBuilds,
  POLLING_API_STATUSES,
} from "../../lib/api";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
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
import { FilterSelect } from "../../components/ui/FilterSelect";
import { KebabMenu } from "../../components/ui/KebabMenu";
import { CirclePlusIcon, InfoIcon } from "../../components/icons";
import {
  BUILD_STATUSES,
  STATUS_TONES,
  getBuildErrorMessage,
  shouldShowBuildErrorInfo,
  type Build,
} from "./builds-data";
import { UploadBuildDialog } from "./UploadBuildDialog";

const ALL_STATUSES = "all";
const POLL_INTERVAL_MS = 4000;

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
  const [errorBuild, setErrorBuild] = useState<Build | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Build | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadBuilds = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { items } = await fetchBuilds({ page: 1, limit: 100 });
      setBuilds(items);
    } catch (err) {
      if (!silent) {
        const message = err instanceof Error ? err.message : "Failed to load builds";
        toast.error(message);
        setBuilds([]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const hasPendingBuilds = useMemo(
    () => builds.some((b) => POLLING_API_STATUSES.has((b.apiStatus ?? "").toLowerCase())),
    [builds],
  );

  useEffect(() => {
    void loadBuilds();
  }, [loadBuilds]);

  useEffect(() => {
    if (!hasPendingBuilds) return;
    const id = setInterval(() => void loadBuilds(true), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [hasPendingBuilds, loadBuilds]);

  async function handleApprove(buildId: string) {
    if (actionLoading) return;
    setActionLoading(buildId);
    try {
      await approveBuild(buildId);
      toast.success("Build approved — Ready for Testing");
      await loadBuilds();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDeactivateConfirm() {
    if (!deactivateTarget || actionLoading) return;
    const build = deactivateTarget;
    setActionLoading(build.buildId);
    try {
      await deactivateBuild(build.buildId, build.apiStatus ?? build.status);
      toast.success("Build deactivated");
      setDeactivateTarget(null);
      await loadBuilds();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message);
        await loadBuilds();
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to deactivate build");
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDownload(buildId: string) {
    if (actionLoading) return;
    setActionLoading(buildId);
    try {
      await downloadBuild(buildId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed");
    } finally {
      setActionLoading(null);
    }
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

  function canDeactivate(build: Build): boolean {
    const apiStatus = (build.apiStatus ?? "").toLowerCase();
    return DEACTIVATE_ALLOWED_API_STATUSES.has(build.apiStatus ?? "") ||
      DEACTIVATE_ALLOWED_API_STATUSES.has(apiStatus);
  }

  function openBuildDetail(buildId: string) {
    navigate(`/app-direct/builds/${buildId}`);
  }

  function buildMenuItems(build: Build) {
    return [
      {
        label: "View details",
        onSelect: () => openBuildDetail(build.buildId),
      },
      ...(build.status === "Pending Review"
        ? [{
            label: "Approve build",
            onSelect: () => void handleApprove(build.buildId),
          }]
        : []),
      ...(shouldShowBuildErrorInfo(build)
        ? [{ label: "View error details", onSelect: () => setErrorBuild(build) }]
        : []),
      {
        label: "Download build",
        onSelect: () => void handleDownload(build.buildId),
      },
      ...(canDeactivate(build)
        ? [{
            label: "Deactivate",
            onSelect: () => setDeactivateTarget(build),
          }]
        : []),
    ];
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Builds" },
        ]}
      />

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Builds</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Manage APK versions uploaded to App Direct.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {import.meta.env.DEV && (
            <Button
              variant="secondary"
              hidden
              onClick={() => navigate("/app-direct/builds/flow-test")}
            >
              Penetration test
            </Button>
          )}
          <UploadBuildDialog
            existingBuilds={builds}
            onUploaded={() => void loadBuilds()}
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
      </div>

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

      <div className="mt-4 min-h-0 flex-1 rounded-[10px] border border-zinc-200 bg-white p-4 pt-0 md:p-6">
        <div className="hidden h-full overflow-auto md:block">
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
                    onClick={() => openBuildDetail(build.buildId)}
                    className="cursor-pointer transition-colors duration-100 hover:bg-zinc-50"
                  >
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {build.versionCode}
                    </td>
                    <td className="h-[52px] max-w-[209px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {build.versionName}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Chip label={build.status} tone={STATUS_TONES[build.status]} />
                        {shouldShowBuildErrorInfo(build) && (
                          <button
                            type="button"
                            aria-label={`View review failure details for ${build.versionCode}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setErrorBuild(build);
                            }}
                            className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-red-500 transition-colors duration-150 hover:bg-red-500/10"
                          >
                            <InfoIcon aria-hidden className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </span>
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
                        items={buildMenuItems(build)}
                      />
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
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-zinc-900">No builds found</p>
              <p className="mt-1 text-sm text-zinc-500">
                Try adjusting your search or status filter.
              </p>
            </div>
          ) : (
            filtered.map((build) => (
              <div
                key={build.buildId}
                className="flex items-start gap-2 rounded-[10px] border border-zinc-200 p-4"
              >
                <button
                  type="button"
                  onClick={() => openBuildDetail(build.buildId)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-sm font-medium text-zinc-900">{build.versionName}</p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {build.versionCode} · {build.dateCreated}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Chip label={build.status} tone={STATUS_TONES[build.status]} />
                    {shouldShowBuildErrorInfo(build) && (
                      <button
                        type="button"
                        aria-label={`View review failure details for ${build.versionCode}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setErrorBuild(build);
                        }}
                        className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-red-500"
                      >
                        <InfoIcon aria-hidden className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <span className="text-sm text-zinc-500">
                      {build.installs.toLocaleString("en-US")} installs
                    </span>
                  </div>
                </button>
                <KebabMenu
                  label={`Actions for build ${build.versionCode}`}
                  items={buildMenuItems(build)}
                />
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog open={errorBuild != null} onOpenChange={(open) => !open && setErrorBuild(null)}>
        <DialogContent size="sm" closeLabel="Close error details">
          <DialogHeader>
            <DialogTitle>Review Failed</DialogTitle>
            <DialogDescription>
              {errorBuild
                ? `${errorBuild.versionName} (${errorBuild.versionCode}) failed review.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {errorBuild?.error?.code != null && (
              <div>
                <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
                  Error code
                </p>
                <p className="mt-1 font-mono text-sm text-zinc-900">
                  {String(errorBuild.error.code)}
                  {errorBuild.error.name ? ` (${errorBuild.error.name})` : ""}
                </p>
              </div>
            )}
            {errorBuild?.error?.code == null && errorBuild?.error?.name && (
              <div>
                <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
                  Error code
                </p>
                <p className="mt-1 font-mono text-sm text-zinc-900">{errorBuild.error.name}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Message</p>
              <p className="mt-1 text-sm leading-5 text-zinc-700">
                {errorBuild ? getBuildErrorMessage(errorBuild.error) : ""}
              </p>
            </div>
          </div>
          {errorBuild && (
            <DialogFooter>
              <Button
                variant="secondary"
                onClick={() => {
                  const id = errorBuild.buildId;
                  setErrorBuild(null);
                  openBuildDetail(id);
                }}
              >
                View full details
              </Button>
              <DialogClose asChild>
                <Button>Close</Button>
              </DialogClose>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deactivateTarget != null} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <DialogContent size="sm" closeLabel="Close deactivate confirmation">
          <DialogHeader>
            <DialogTitle>Deactivate Build</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate this build?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={!!actionLoading}>Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={!!actionLoading}
              onClick={() => void handleDeactivateConfirm()}
            >
              Deactivate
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
          <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
          <div className="mt-2 h-4 w-48 animate-pulse rounded bg-zinc-100" />
          <div className="mt-3 h-6 w-24 animate-pulse rounded-full bg-zinc-100" />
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
