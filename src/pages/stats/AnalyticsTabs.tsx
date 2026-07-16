import type { ReactNode } from "react";
import { Select } from "../../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import type { VersionAdoptionRow } from "./stats-data";

export type AnalyticsView = "project" | "version";

interface AnalyticsTabsProps {
  view: AnalyticsView;
  onViewChange: (view: AnalyticsView) => void;
  versions: VersionAdoptionRow[];
  selectedVersion: string;
  onVersionChange: (buildId: string) => void;
  children: ReactNode;
}

/** Project Level vs Version Breakdown toggle; the latter adds a version filter. */
export function AnalyticsTabs({
  view,
  onViewChange,
  versions,
  selectedVersion,
  onVersionChange,
  children,
}: AnalyticsTabsProps) {
  return (
    <Tabs value={view} onChange={(v) => onViewChange(v as AnalyticsView)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="project">Project Level</TabsTrigger>
          <TabsTrigger value="version">Version Breakdown</TabsTrigger>
        </TabsList>
        {view === "version" && (
          <div className="w-[200px]">
            <Select
              id="stats-version-filter"
              aria-label="Version"
              options={versions.map((v) => ({
                value: v.buildId,
                label: v.versionName,
                detail: v.versionCode,
              }))}
              value={selectedVersion}
              onChange={onVersionChange}
              placeholder="Select a version"
            />
          </div>
        )}
      </div>
      <TabsContent value={view}>{children}</TabsContent>
    </Tabs>
  );
}
