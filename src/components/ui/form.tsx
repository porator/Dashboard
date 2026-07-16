import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Label } from "./input";

/** Inline validation message (shadcn FormMessage). Renders nothing when empty. */
export function FormMessage({ children, id }: { children?: ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-sm leading-5 text-destructive">
      {children}
    </p>
  );
}

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + FormMessage with design-system spacing (8px). */
export function FormField({ label, htmlFor, error, children, className }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FormMessage id={`${htmlFor}-error`}>{error}</FormMessage>
    </div>
  );
}
