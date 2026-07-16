import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface AlertProps {
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: "default" | "destructive";
  className?: string;
}

/** Design-system Alert (shadcn alert): inline banner with optional trailing action. */
export function Alert({ title, description, action, variant = "default", className }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start justify-between gap-4 rounded-md border px-4 py-3",
        variant === "destructive"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-border-token bg-muted text-foreground",
        className,
      )}
    >
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description && (
          <p
            className={cn(
              "mt-0.5 text-sm",
              variant === "destructive" ? "text-destructive/80" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
