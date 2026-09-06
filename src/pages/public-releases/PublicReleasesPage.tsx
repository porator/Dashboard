import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { fetchBuilds, fetchPublicReleases } from "../../lib/api";
import { CirclePlusIcon } from "../../components/icons";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { KebabMenu } from "../../components/ui/KebabMenu";
import { CreatePublicReleaseDialog } from "./CreatePublicReleaseDialog";
import { EditPublicReleaseDialog } from "./EditPublicReleaseDialog";
import { STATUS_TONES, type PublicRelease } from "./public-releases-data";

const COLUMNS = ["Release Name", "Build", "Update Type", "Distribution", "Status", "Created"];

export function PublicReleasesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState<PublicRelease[]>([]);
  const [buildOptions, setBuildOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [editingRelease, setEditingRelease] = useState<PublicRelease | null>(null);

  const loadReleases = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await fetchPublicReleases({ page: 1, limit: 100 });
      setReleases(items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load public releases");
      setReleases([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBuildOptions = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void loadReleases();
    void loadBuildOptions();
  }, [loadReleases, loadBuildOptions]);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Public Releases" },
        ]}
      />

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-semibold text-zinc-900">Public Releases</h1>
          <p className="mt-1 text-sm leading-5 text-zinc-500">
            Ship builds to production with controlled rollout.
          </p>
        </div>
        <CreatePublicReleaseDialog
          buildOptions={buildOptions}
          onCreated={() => {
            void loadReleases();
            void loadBuildOptions();
          }}
          trigger={
            <button
              type="button"
              className="flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800"
            >
              <CirclePlusIcon aria-hidden className="h-4 w-4" />
              Create Public Release
            </button>
          }
        />
      </div>

      <div className="mt-5 min-h-0 flex-1 rounded-[10px] border border-zinc-200 bg-white p-4 pt-0 md:p-6">
        <div className="hidden h-full overflow-auto md:block">
          <table className="w-full min-w-[820px] border-collapse text-sm">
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
              ) : releases.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center">
                    <p className="text-sm font-medium text-zinc-900">No public releases yet</p>
                  </td>
                </tr>
              ) : (
                releases.map((release) => (
                  <tr key={release.id} className="transition-colors duration-100 hover:bg-zinc-50">
                    <td className="h-[52px] max-w-[240px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {release.name}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                      {release.build}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 text-zinc-900">
                      {release.updateType}
                    </td>
                    <td className="h-[52px] max-w-[220px] truncate border-b border-zinc-200 px-4 text-zinc-900">
                      {release.distribution}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4">
                      <Chip label={release.status} tone={STATUS_TONES[release.status]} />
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-4 whitespace-nowrap text-zinc-900">
                      {release.created}
                    </td>
                    <td className="h-[52px] border-b border-zinc-200 px-2">
                      <KebabMenu
                        label={`Actions for ${release.name}`}
                        items={[{ label: "Edit", onSelect: () => setEditingRelease(release) }]}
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
          ) : releases.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-zinc-900">No public releases yet</p>
            </div>
          ) : (
            releases.map((release) => (
              <div
                key={release.id}
                className="flex items-start gap-2 rounded-[10px] border border-zinc-200 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900">{release.name}</p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {release.build} · {release.created}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {release.updateType} · {release.distribution}
                  </p>
                  <div className="mt-2">
                    <Chip label={release.status} tone={STATUS_TONES[release.status]} />
                  </div>
                </div>
                <KebabMenu
                  label={`Actions for ${release.name}`}
                  items={[{ label: "Edit", onSelect: () => setEditingRelease(release) }]}
                />
              </div>
            ))
          )}
        </div>
      </div>

      <EditPublicReleaseDialog
        release={editingRelease}
        onOpenChange={(open) => !open && setEditingRelease(null)}
        onSaved={() => void loadReleases()}
      />
    </div>
  );
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="rounded-[10px] border border-zinc-200 p-4">
          <div className="h-4 w-36 animate-pulse rounded bg-zinc-100" />
          <div className="mt-2 h-4 w-48 animate-pulse rounded bg-zinc-100" />
          <div className="mt-3 h-6 w-20 animate-pulse rounded-full bg-zinc-100" />
        </div>
      ))}
    </>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 3 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 7 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 6 ? "w-4" : col === 4 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
