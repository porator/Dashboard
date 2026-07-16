import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpDownIcon } from "../../components/icons";
import { Card, CardHeader, CardTitle } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/empty-state";
import { Progress } from "../../components/ui/progress";
import { ScrollArea } from "../../components/ui/scroll-area";
import { Skeleton } from "../../components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { VersionAdoptionRow } from "./stats-data";

export type AdoptionSortKey = "version" | "devices" | "adoption";

interface VersionAdoptionTableProps {
  rows: VersionAdoptionRow[];
  loading: boolean;
  sort: { key: AdoptionSortKey; dir: 1 | -1 };
  onSortChange: (sort: { key: AdoptionSortKey; dir: 1 | -1 }) => void;
}

const SORTABLE: Record<AdoptionSortKey, (r: VersionAdoptionRow) => number> = {
  version: (r) => Number(r.versionCode.replace("#", "")),
  devices: (r) => r.devices,
  adoption: (r) => r.adoption,
};

/** null key = not sortable (Version Name has no independent sort order from Version Code). */
const COLUMNS: Array<{ key: AdoptionSortKey | null; label: string }> = [
  { key: "version", label: "Version Code" },
  { key: null, label: "Version Name" },
  { key: "devices", label: "Devices" },
  { key: "adoption", label: "Adoption" },
];

export function VersionAdoptionTable({ rows, loading, sort, onSortChange }: VersionAdoptionTableProps) {
  const navigate = useNavigate();

  const sorted = useMemo(() => {
    const value = SORTABLE[sort.key];
    return [...rows].sort((a, b) => (value(a) - value(b)) * sort.dir);
  }, [rows, sort]);

  function toggleSort(key: AdoptionSortKey) {
    onSortChange(sort.key === key ? { key, dir: sort.dir === 1 ? -1 : 1 } : { key, dir: -1 });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Version Adoption</CardTitle>
      </CardHeader>
      <ScrollArea className="max-w-full">
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {COLUMNS.map((col) => (
                <TableHead
                  key={col.label}
                  aria-sort={
                    col.key && sort.key === col.key ? (sort.dir === 1 ? "ascending" : "descending") : undefined
                  }
                >
                  {col.key ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key!)}
                      className={`flex items-center gap-1.5 rounded-[4px] transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none ${
                        sort.key === col.key ? "text-foreground" : ""
                      }`}
                    >
                      {col.label}
                      <ArrowUpDownIcon aria-hidden className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    col.label
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <AdoptionSkeletonRows />
            ) : sorted.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="p-0">
                  <EmptyState
                    title="No analytics available"
                    description="Try changing the selected date range."
                  />
                </TableCell>
              </TableRow>
            ) : (
              sorted.map((row) => (
                <TableRow
                  key={row.buildId}
                  onClick={() => navigate(`/app-direct/builds/${row.buildId}`)}
                  className="cursor-pointer"
                >
                  <TableCell className="whitespace-nowrap">{row.versionCode}</TableCell>
                  <TableCell className="whitespace-nowrap">{row.versionName}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.devices.toLocaleString("en-US")}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Progress value={row.adoption} className="flex-1" aria-label={`${row.versionName} adoption`} />
                      <span className="w-12 shrink-0 text-right whitespace-nowrap text-foreground">
                        {row.adoption.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ScrollArea>
    </Card>
  );
}

function AdoptionSkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }, (_, row) => (
        <TableRow key={row} className="hover:bg-transparent">
          {Array.from({ length: 4 }, (_, col) => (
            <TableCell key={col}>
              <Skeleton className={col === 2 ? "h-2 w-full" : "h-4 w-16"} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
