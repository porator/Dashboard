import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ApiError,
  approveBuild,
  deactivateBuild,
  DEACTIVATE_ALLOWED_API_STATUSES,
  downloadBuild,
  fetchBuildDetail,
  POLLING_API_STATUSES,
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
import { InfoIcon } from "../../components/icons";
import { STATUS_TONES, getBuildErrorMessage, isFailedBuildStatus, type BuildDetail } from "./builds-data";

const POLL_INTERVAL_MS = 4000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BuildDetailPage() {
  const { buildId } = useParams<{ buildId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [build, setBuild] = useState<BuildDetail | null>(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadBuild = useCallback(
    async (silent = false) => {
      if (!buildId) {
        setBuild(null);
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const data = await fetchBuildDetail(buildId);
        setBuild(data);
      } catch (err) {
        if (!silent) {
          toast.error(err instanceof Error ? err.message : "Failed to load build");
          setBuild(null);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [buildId],
  );

  useEffect(() => {
    void loadBuild();
  }, [loadBuild]);

  const shouldPoll =
    build?.apiStatus != null && POLLING_API_STATUSES.has(build.apiStatus.toLowerCase());

  useEffect(() => {
    if (!shouldPoll) return;
    const id = setInterval(() => void loadBuild(true), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [shouldPoll, loadBuild]);

  function canDeactivate(detail: BuildDetail): boolean {
    const apiStatus = (detail.apiStatus ?? "").toLowerCase();
    return (
      DEACTIVATE_ALLOWED_API_STATUSES.has(detail.apiStatus ?? "") ||
      DEACTIVATE_ALLOWED_API_STATUSES.has(apiStatus)
    );
  }

  async function handleApprove() {
    if (!build || actionLoading) return;
    setActionLoading(true);
    try {
      await approveBuild(build.buildId);
      toast.success("Build approved — Ready for Testing");
      await loadBuild();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeactivateConfirm() {
    if (!build || actionLoading) return;
    setActionLoading(true);
    try {
      await deactivateBuild(build.buildId, build.apiStatus ?? build.status);
      toast.success("Build deactivated");
      setDeactivateOpen(false);
      await loadBuild();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message);
        await loadBuild();
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to deactivate build");
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDownload() {
    if (!build || actionLoading) return;
    setActionLoading(true);
    try {
      await downloadBuild(build.buildId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed");
    } finally {
      setActionLoading(false);
    }
  }

  if (!loading && !build) {
    return (
      <div className="flex min-h-0 flex-1 flex-col p-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6">
        <Breadcrumb
          items={[
            { label: "App Direct", onNavigate: () => navigate("/app-direct/builds") },
            { label: "Builds", onNavigate: () => navigate("/app-direct/builds") },
            { label: "Not found" },
          ]}
        />
        <div className="mt-8 flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-base font-semibold text-zinc-900">Build not found</p>
          <Button variant="secondary" onClick={() => navigate("/app-direct/builds")}>
            Back to Builds
          </Button>
        </div>
      </div>
    );
  }

  const title = loading
    ? "…"
    : `${build!.versionName} (${build!.versionCode})`;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 md:min-h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate("/app-direct/builds") },
          { label: "Builds", onNavigate: () => navigate("/app-direct/builds") },
          { label: title },
        ]}
      />

      <button
        type="button"
        onClick={() => navigate("/app-direct/builds")}
        className="mt-2 text-sm text-indigo-600 hover:text-indigo-800"
      >
        ← Back to Builds
      </button>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          {loading ? (
            <div className="h-8 w-64 animate-pulse rounded bg-zinc-100" />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl leading-8 font-semibold text-zinc-900">{title}</h1>
                <Chip label={build!.status} tone={STATUS_TONES[build!.status]} />
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <MetaItem label="Build ID">{build!.buildId}</MetaItem>
                {build!.applicationId && (
                  <MetaItem label="Application ID">{build!.applicationId}</MetaItem>
                )}
                {build!.platform && <MetaItem label="Platform">{build!.platform}</MetaItem>}
                {build!.apiStatus && (
                  <MetaItem label="API status">
                    <code className="font-mono text-xs">{build!.apiStatus}</code>
                  </MetaItem>
                )}
                {build!.isAppchargeApproved != null && (
                  <MetaItem label="Appcharge approved">
                    {build!.isAppchargeApproved ? "Yes" : "No"}
                  </MetaItem>
                )}
                <MetaItem label="Created">{build!.dateCreated}</MetaItem>
                {build!.updatedAt && <MetaItem label="Updated">{build!.updatedAt}</MetaItem>}
                <MetaItem label="Installs">{build!.installs.toLocaleString("en-US")}</MetaItem>
              </dl>
            </>
          )}
        </div>

        {!loading && build && (
          <div className="flex flex-wrap gap-2">
            {build.status === "Pending Review" && (
              <Button disabled={actionLoading} onClick={() => void handleApprove()}>
                Approve build
              </Button>
            )}
            <Button variant="secondary" disabled={actionLoading} onClick={() => void handleDownload()}>
              Download APK
            </Button>
            {canDeactivate(build) && (
              <Button
                variant="destructive"
                disabled={actionLoading}
                onClick={() => setDeactivateOpen(true)}
              >
                Deactivate
              </Button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-[10px] border border-zinc-200 bg-white" />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {isFailedBuildStatus(build!) && (
            <DetailCard title="Review Error" className="lg:col-span-2">
              <div className="flex gap-3 rounded-[6px] border border-red-200 bg-red-50 p-4">
                <InfoIcon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div className="min-w-0">
                  {(build!.error?.code != null || build!.error?.name) && (
                    <p className="font-mono text-xs text-red-700">
                      {build!.error?.code != null ? String(build!.error.code) : ""}
                      {build!.error?.code != null && build!.error?.name ? " " : ""}
                      {build!.error?.name ? `(${build!.error.name})` : ""}
                    </p>
                  )}
                  <p className="mt-1 text-sm leading-5 text-red-800">
                    {getBuildErrorMessage(build!.error)}
                  </p>
                </div>
              </div>
            </DetailCard>
          )}

          <DetailCard title="Overview" className="lg:col-span-2">
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Version code">{build!.versionCode}</Field>
              <Field label="Version name">{build!.versionName}</Field>
              <Field label="Status">{build!.status}</Field>
              {build!.versionCodeRaw != null && (
                <Field label="Version code (numeric)">{build!.versionCodeRaw}</Field>
              )}
              {build!.extractedAt && <Field label="Metadata extracted">{build!.extractedAt}</Field>}
            </dl>
          </DetailCard>

          {build!.changelog && (
            <DetailCard title="Changelog" className="lg:col-span-2">
              <p className="text-sm leading-6 whitespace-pre-wrap text-zinc-700">{build!.changelog}</p>
            </DetailCard>
          )}

          {build!.publicRelease && (
            <DetailCard title="Public Release" className="lg:col-span-2">
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Release name">{build!.publicRelease.name}</Field>
                <Field label="Update type">{build!.publicRelease.updateType}</Field>
                <Field label="Distribution">{build!.publicRelease.distribution}</Field>
                <Field label="Activated">{build!.publicRelease.activatedAt}</Field>
                {build!.publicRelease.countries.length > 0 && (
                  <Field label="Countries" className="sm:col-span-2 lg:col-span-3">
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {build!.publicRelease.countries.map((country) => (
                        <span
                          key={country}
                          className="rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-medium text-violet-700"
                        >
                          {country}
                        </span>
                      ))}
                    </div>
                  </Field>
                )}
                {build!.publicRelease.releaseConfiguration?.message && (
                  <Field label="Update message" className="sm:col-span-2 lg:col-span-3">
                    {build!.publicRelease.releaseConfiguration.message}
                  </Field>
                )}
                {build!.publicRelease.releaseConfiguration?.fallbackUrl && (
                  <Field label="Fallback URL" className="sm:col-span-2">
                    <a
                      href={build!.publicRelease.releaseConfiguration.fallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-indigo-600 hover:text-indigo-800"
                    >
                      {build!.publicRelease.releaseConfiguration.fallbackUrl}
                    </a>
                  </Field>
                )}
                {build!.publicRelease.releaseConfiguration?.fallbackMessage && (
                  <Field label="Fallback message" className="sm:col-span-2">
                    {build!.publicRelease.releaseConfiguration.fallbackMessage}
                  </Field>
                )}
              </dl>
            </DetailCard>
          )}

          {build!.file && (
            <DetailCard title="APK File">
              <dl className="grid gap-4">
                <Field label="Download size">{formatBytes(build!.file.sizeBytes)}</Field>
                <Field label="Installation size">
                  {formatBytes(build!.file.installationSizeBytes)}
                </Field>
                <Field label="Total size">{formatBytes(build!.file.totalSizeBytes)}</Field>
                <Field label="SHA-256">
                  <code className="break-all font-mono text-xs text-zinc-700">{build!.file.sha256}</code>
                </Field>
                {build!.extractedAt && <Field label="Extracted">{build!.extractedAt}</Field>}
              </dl>
            </DetailCard>
          )}

          {build!.appMetadata && (
            <DetailCard title="App Metadata">
              <dl className="grid gap-4">
                {build!.appMetadata.applicationName && (
                  <Field label="Application name">{build!.appMetadata.applicationName}</Field>
                )}
                {build!.appMetadata.minSdkVersion != null && (
                  <Field label="Min SDK">{build!.appMetadata.minSdkVersion}</Field>
                )}
                {build!.appMetadata.targetSdkVersion != null && (
                  <Field label="Target SDK">{build!.appMetadata.targetSdkVersion}</Field>
                )}
                {build!.appMetadata.buildVariant && (
                  <Field label="Build variant">{build!.appMetadata.buildVariant}</Field>
                )}
                <Field label="Native ABIs">
                  {build!.appMetadata.nativeCodeAbis.length > 0
                    ? build!.appMetadata.nativeCodeAbis.join(", ")
                    : "Universal (no native libs)"}
                </Field>
              </dl>
            </DetailCard>
          )}

          {build!.signingInfo && (
            <DetailCard title="Signing Certificate" className="lg:col-span-2">
              <dl className="grid gap-4 sm:grid-cols-2">
                {build!.signingInfo.dn && (
                  <Field label="Subject DN" className="sm:col-span-2">
                    <code className="break-all font-mono text-xs text-zinc-700">
                      {build!.signingInfo.dn}
                    </code>
                  </Field>
                )}
                {build!.signingInfo.sha256 && (
                  <Field label="Cert SHA-256">
                    <code className="break-all font-mono text-xs text-zinc-700">
                      {build!.signingInfo.sha256}
                    </code>
                  </Field>
                )}
                {build!.signingInfo.sha1 && (
                  <Field label="Cert SHA-1">
                    <code className="break-all font-mono text-xs text-zinc-700">
                      {build!.signingInfo.sha1}
                    </code>
                  </Field>
                )}
                {build!.signingInfo.md5 && (
                  <Field label="Cert MD5">
                    <code className="break-all font-mono text-xs text-zinc-700">
                      {build!.signingInfo.md5}
                    </code>
                  </Field>
                )}
              </dl>
            </DetailCard>
          )}

          {build!.permissions.length > 0 && (
            <DetailCard title={`Permissions (${build!.permissions.length})`} className="lg:col-span-2">
              <ul className="max-h-64 space-y-1 overflow-auto pr-2 text-sm text-zinc-700">
                {build!.permissions.map((permission) => (
                  <li key={permission} className="font-mono text-xs leading-5">
                    {permission}
                  </li>
                ))}
              </ul>
            </DetailCard>
          )}
        </div>
      )}

      {build && (
        <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
          <DialogContent size="sm" closeLabel="Close deactivate confirmation">
            <DialogHeader>
              <DialogTitle>Deactivate Build</DialogTitle>
              <DialogDescription>
                Are you sure you want to deactivate {build.versionName} ({build.versionCode})?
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
                onClick={() => void handleDeactivateConfirm()}
              >
                Deactivate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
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

function DetailCard({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[10px] border border-zinc-200 bg-white p-5 ${className}`}
    >
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs tracking-wide text-zinc-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-900">{children}</dd>
    </div>
  );
}
