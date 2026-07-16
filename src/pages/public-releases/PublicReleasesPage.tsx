import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CirclePlusIcon } from "../../components/icons";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Chip } from "../../components/ui/Chip";
import { CreatePublicReleaseDialog } from "./CreatePublicReleaseDialog";
import type { CreateReleaseValues } from "./create-release-schema";

type ReleaseStatus = "Live" | "Rolling Out" | "Completed";

const STATUS_TONES: Record<ReleaseStatus, string> = {
  Live: "bg-green-500/20 text-green-600",
  "Rolling Out": "bg-blue-500/20 text-blue-500",
  Completed: "bg-zinc-500/20 text-zinc-500",
};

interface PublicRelease {
  id: string;
  name: string;
  build: string;
  updateType: string;
  distribution: string;
  status: ReleaseStatus;
  created: string;
}

const BUILD_OPTIONS = [
  { value: "3.5.0 (#148)", label: "3.5.0 (#148)" },
  { value: "3.4.9 (#147)", label: "3.4.9 (#147)" },
  { value: "3.4.2 (#142)", label: "3.4.2 (#142)" },
  { value: "3.4.1 (#141)", label: "3.4.1 (#141)" },
  { value: "3.3.9 (#137)", label: "3.3.9 (#137)" },
];

/* Mock data; swap for the API result. */
const MOCK_RELEASES: PublicRelease[] = [
  { id: "pub_01", name: "Spring rollout", build: "3.4.2 (#142)", updateType: "Suggested", distribution: "Global", status: "Live", created: "20/04/2026" },
  { id: "pub_02", name: "EU compliance update", build: "3.4.1 (#141)", updateType: "Forced", distribution: "Selective (8 countries)", status: "Completed", created: "02/04/2026" },
  { id: "pub_03", name: "Winter promo", build: "3.3.9 (#137)", updateType: "Suggested", distribution: "Global", status: "Completed", created: "20/01/2026" },
];

const COLUMNS = ["Release Name", "Build", "Update Type", "Distribution", "Status", "Created"];

export function PublicReleasesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState<PublicRelease[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setReleases(MOCK_RELEASES);
      setLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  function handleCreated(values: CreateReleaseValues) {
    const newRelease: PublicRelease = {
      id: `pub_${Math.abs(values.releaseName.length * 7919 + releases.length)}`,
      name: values.releaseName,
      build: values.build,
      updateType: values.updateType,
      distribution:
        values.distribution === "Global"
          ? "Global"
          : `Selective (${values.countries.length} ${values.countries.length === 1 ? "country" : "countries"})`,
      status: "Rolling Out",
      created: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    };
    setReleases((prev) => [newRelease, ...prev]);
  }

  return (
    <div className="flex h-[calc(100vh-20px)] max-w-[1192px] flex-col p-6 pb-0">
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
          buildOptions={BUILD_OPTIONS}
          onCreated={handleCreated}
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

      <div className="mt-5 min-h-0 flex-1 rounded-[10px] border border-zinc-200 bg-white p-6 pt-0">
        <div className="h-full overflow-auto">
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
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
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

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 3 }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: 6 }, (_, col) => (
            <td key={col} className="h-[52px] border-b border-zinc-200 px-4">
              <div
                className={`h-4 animate-pulse rounded bg-zinc-100 ${
                  col === 4 ? "w-20 rounded-full" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
