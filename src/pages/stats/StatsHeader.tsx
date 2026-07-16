import { useNavigate } from "react-router-dom";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { Select } from "../../components/ui/select";
import { DATE_RANGES, type DateRangeValue } from "./stats-data";

const RANGE_OPTIONS = DATE_RANGES.map((r) => ({ value: r.value, label: r.label }));

interface StatsHeaderProps {
  range: DateRangeValue;
  onRangeChange: (value: DateRangeValue) => void;
}

export function StatsHeader({ range, onRangeChange }: StatsHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Breadcrumb
          items={[
            { label: "App Direct", onNavigate: () => navigate(-1) },
            { label: "Stats" },
          ]}
        />
        <h1 className="mt-2 text-2xl leading-8 font-semibold text-zinc-900">Stats</h1>
        <p className="mt-1 text-sm leading-5 text-zinc-500">
          Monitor installs, updates and revenue.
        </p>
      </div>
      <div className="w-[200px]">
        <Select
          id="stats-date-range"
          aria-label="Date range"
          options={RANGE_OPTIONS}
          value={range}
          onChange={(v) => onRangeChange(v as DateRangeValue)}
        />
      </div>
    </div>
  );
}
