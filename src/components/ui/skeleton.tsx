import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

/** Design-system Skeleton (shadcn skeleton): pulsing muted block. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn("motion-safe:animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}
