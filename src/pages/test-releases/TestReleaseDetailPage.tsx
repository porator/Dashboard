import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ApiError,
  fetchBuilds,
  fetchTestReleaseDetail,
  markTestReleaseFailed,
  removeTesterFromRelease,
} from "../../lib/api";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Tooltip } from "../../components/ui/tooltip";
import { CirclePlusIcon } from "../../components/icons";
import type { Build } from "../builds/builds-data";
import { CreatePublicReleaseDialog } from "../public-releases/CreatePublicReleaseDialog";
import { AddTestersToReleaseDialog } from "./AddTestersToReleaseDialog";
import {
  isTesterInstalled,
  RELEASE_STATUS_TONES,
  TESTER_ASSIGNMENT_STATUS_TONES,
  versionCodeOf,
  type TestRelease,
} from "./test-releases-data";

const TESTING_FAILED_API = new Set(["testing_failed", "TESTING_FAILED"]);

export function TestReleaseDetailPage() {
  const { releaseId } = useParams<{ releaseId: string }>();
  const navigate = useNavigate();
  const versionCode = releaseId ? Number(releaseId) : NaN;
  const [loading, setLoading] = useState(true);
  const [release, setRelease] = useState<TestRelease | null>(null);
  const [build, setBuild] = useState<Build | null>(null);
  const [addTestersOpen, setAddTestersOpen] = useState(false);
  const [failConfirmOpen, setFailConfirmOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [buildOptions, setBuildOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [actionLoading, setActionLoading] = useState(false);

  const loadRelease = useCallback(async () => {
    if (!Number.isFinite(versionCode)) {
      setRelease(null);
      setBuild(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchTestReleaseDetail(versionCode);
      setRelease(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load test release");
      setRelease(null);
      navigate("/app-direct/test-releases");
    } finally {
      setLoading(false);
    }
  }, [versionCode, navigate]);

  useEffect(() => {
    void loadRelease();
  }, [loadRelease]);

  useEffect(() => {
    if (!release) {
      setBuild(null);
      return;
    }
    void (async () => {
      try {
        const { items } = await fetchBuilds({ page: 1, limit: 100 });
        const match = items.find(
          (b) => Number(b.versionCode.replace("#", "")) === release.versionCode,
        );
        setBuild(match ?? null);
      } catch {
        setBuild(null);
      }
    })();
  }, [release?.versionCode]);

  useEffect(() => {
    if (!promoteOpen) return;
    void (async () => {
      try {
        const { items } = await fetchBuilds({ page: 1, limit: 100 });
        const eligible = items.filter((b) => b.status === "Testing Active");
        setBuildOptions(
          eligible.map((b) => ({
            value: `${b.versionName} (${b.versionCode})`,
            label: `${b.versionName} (${b.versionCode})`,
          })),
        );
      } catch {
        setBuildOptions([]);
      }
    })();
  }, [promoteOpen]);

  const buildValue = useMemo(
    () => (release ? `${release.versionName} (#${release.versionCode})` : ""),
    [release],
  );

  const promoteBuildOptions = useMemo(() => {
    if (!release) return buildOptions;
    return buildOptions.some((o) => o.value === buildValue)
      ? buildOptions
      : [{ value: buildValue, label: buildValue }, ...buildOptions];
  }, [release, buildValue, buildOptions]);

  const deactivated = release?.status === "Deactivated";
  const buildFailed = build?.apiStatus != null && TESTING_FAILED_API.has(build.apiStatus);
  const buildEditable = !build || build.status === "Testing Active";
  const canShowActions = !deactivated && !buildFailed;
  const canPromote = build != null && build.status === "Testing Active";
  const canAddTesters = release?.status === "Active Testing" && buildEditable;

  async function handleRemoveTester(playerId: string) {
    if (!release || actionLoading) return;
    setActionLoading(true);
    try {
      await removeTesterFromRelease(versionCode, playerId);
      toast.success("Tester removed from this release");
      await loadRelease();
    } catch (err) {
      if (err instanceof ApiError && err.code === "TESTER_ALREADY_INSTALLED") {
        toast.error(err.message);
        await loadRelease();
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to remove tester");
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleMarkFailed() {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await markTestReleaseFailed(versionCode);
      setFailConfirmOpen(false);
      toast.success("Test marked as failed");
      await loadRelease();
    } catch (err) {
      if (err instanceof ApiError && err.code === "TEST_RELEASE_NOT_EDITABLE") {
        toast.error(err.message);
        await loadRelease();
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to mark test release as failed");
      }
    } finally {
      setActionLoading(false);
    }
  }

  function handlePromoted() {
    toast.success("Public release created — OTA delivery active");
    navigate("/app-direct/public-releases");
  }

  if (!loading && !release) {
    return (
      <div className="flex min-h-0 flex-1 flex-col p-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6">
        <Breadcrumb
          items={[
            { label: "App Direct", onNavigate: () => navigate("/app-direct/builds") },
            { label: "Test Releases", onNavigate: () => navigate("/app-direct/test-releases") },
            { label: "Not found" },
          ]}
        />
        <div className="mt-8 flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-base font-semibold text-zinc-900">Test release not found</p>
          <Button variant="secondary" onClick={() => navigate("/app-direct/test-releases")}>
            Back to Test Releases
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate("/app-direct/builds") },
          { label: "Test Releases", onNavigate: () => navigate("/app-direct/test-releases") },
          { label: loading ? "…" : release!.name },
        ]}
      />

      <button
        type="button"
        onClick={() => navigate("/app-direct/test-releases")}
        className="mt-2 text-sm text-indigo-600 hover:text-indigo-800"
      >
        ← Back to Test Releases
      </button>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          {loading ? (
            <div className="h-8 w-64 animate-pulse rounded bg-zinc-100" />
          ) : (
            <>
              <h1 className="text-xl leading-8 font-semibold text-zinc-900">{release!.name}</h1>
              <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <MetaItem label="Version Code">{release!.versionCode}</MetaItem>
                <MetaItem label="Version Name">{release!.versionName}</MetaItem>
                <MetaItem label="Status">
                  <Chip label={release!.status} tone={RELEASE_STATUS_TONES[release!.status]} />
                </MetaItem>
                <MetaItem label="Created At">{release!.createdAt}</MetaItem>
              </dl>
            </>
          )}
        </div>

        {!loading && release && canShowActions && (
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" onClick={() => setFailConfirmOpen(true)}>
              Mark as Failed
            </Button>
            {canPromote && (
              <Button onClick={() => setPromoteOpen(true)}>Promote to Release</Button>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex min-h-0 flex-1 flex-col rounded-[10px] border border-zinc-200 bg-white p-6 pt-0">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-200 py-4">
          <h2 className="text-base font-semibold text-zinc-900">Assigned Testers</h2>
          <Button
            variant="secondary"
            size="sm"
            disabled={!canAddTesters}
            onClick={() => setAddTestersOpen(true)}
          >
            <CirclePlusIcon aria-hidden className="h-4 w-4" />
            Add Testers
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                {["Player ID", "Status", "Status Updated", "Actions"].map((col) => (
                  <th
                    key={col}
                    scope="col"
                    className="h-12 border-b border-zinc-200 px-4 text-left align-middle font-medium text-zinc-500"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : release!.testers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-16 text-center">
                    <p className="text-sm font-medium text-zinc-900">No testers assigned.</p>
                  </td>
                </tr>
              ) : (
                release!.testers.map((tester) => {
                  const installed = isTesterInstalled(tester.status);
                  const removeDisabled = installed || actionLoading;
                  return (
                    <tr key={tester.playerId} className="hover:bg-zinc-50">
                      <td className="h-[52px] border-b border-zinc-200 px-4 text-zinc-900">
                        {tester.playerId}
                      </td>
                      <td className="h-[52px] border-b border-zinc-200 px-4">
                        <Chip
                          label={tester.status}
                          tone={TESTER_ASSIGNMENT_STATUS_TONES[tester.status]}
                        />
                      </td>
                      <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                        {tester.statusUpdated || "—"}
                      </td>
                      <td className="h-[52px] border-b border-zinc-200 px-4">
                        {installed ? (
                          <Tooltip content="This tester has already installed the version and cannot be removed.">
                            <Button variant="ghost" size="sm" disabled>
                              Remove
                            </Button>
                          </Tooltip>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={removeDisabled}
                            onClick={() => void handleRemoveTester(tester.playerId)}
                          >
                            Remove
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {release && (
        <>
          <AddTestersToReleaseDialog
            open={addTestersOpen}
            onOpenChange={setAddTestersOpen}
            versionCode={versionCode}
            assignedIds={release.testers.map((t) => t.playerId)}
            onAdded={() => void loadRelease()}
          />

          <CreatePublicReleaseDialog
            open={promoteOpen}
            onOpenChange={setPromoteOpen}
            buildOptions={promoteBuildOptions}
            defaultValues={{ releaseName: `Release ${release.versionName}`, build: buildValue }}
            onCreated={handlePromoted}
          />

          <Dialog open={failConfirmOpen} onOpenChange={setFailConfirmOpen}>
            <DialogContent size="sm" closeLabel="Close">
              <DialogHeader>
                <DialogTitle>Mark as Failed</DialogTitle>
                <DialogDescription>
                  You are about to mark version {versionCodeOf(release)} as failed. This will stop
                  distribution to any testers who have not yet installed it, and the build will no
                  longer be eligible for promotion to a public release. This action cannot be
                  undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="secondary" disabled={actionLoading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  disabled={actionLoading}
                  onClick={() => void handleMarkFailed()}
                >
                  Mark as Failed
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs tracking-wide text-zinc-500 uppercase">{label}</dt>
      <dd className="mt-0.5 font-medium text-zinc-900">{children}</dd>
    </div>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 3 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 4 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 1 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
