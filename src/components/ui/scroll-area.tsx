import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

/** Design-system Scroll Area: thin-scrollbar overflow container. */
export function ScrollArea({ className, style, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("overflow-auto", className)}
      style={{ scrollbarWidth: "thin", ...style }}
      {...props}
    />
  );
}
