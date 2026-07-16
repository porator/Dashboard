import { cn } from "../../lib/utils";

interface ProgressProps {
  /** 0-100 */
  value: number;
  className?: string;
  /** Indicator color override; defaults to bg-primary. */
  indicatorClassName?: string;
  "aria-label"?: string;
}

/** Design-system Progress (shadcn progress): track bg-muted, filled indicator. */
export function Progress({ value, className, indicatorClassName, ...aria }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      {...aria}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full bg-primary transition-[width] duration-300", indicatorClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
