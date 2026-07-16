import { useRef } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "../../lib/utils";

export interface RadioCardOption {
  value: string;
  title: string;
  description: string;
}

interface RadioCardGroupProps {
  options: RadioCardOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Accessible name for the radiogroup (matches the visible Label). */
  "aria-label": string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

/**
 * Design-system Radio Cards (Radio Group of bordered option cards with title
 * and description). Roving tabindex; arrow keys move the selection.
 */
export function RadioCardGroup({
  options,
  value,
  onChange,
  disabled,
  ...aria
}: RadioCardGroupProps) {
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const current = options.findIndex((o) => o.value === value);
    let next = -1;
    if (["ArrowRight", "ArrowDown"].includes(e.key)) {
      next = (current + 1) % options.length;
    } else if (["ArrowLeft", "ArrowUp"].includes(e.key)) {
      next = (current - 1 + options.length) % options.length;
    }
    if (next >= 0) {
      e.preventDefault();
      onChange(options[next].value);
      itemRefs.current[next]?.focus();
    }
  }

  return (
    <div
      role="radiogroup"
      onKeyDown={onKeyDown}
      className="grid gap-2 sm:grid-cols-2"
      {...aria}
    >
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-start gap-3 rounded-md border p-3 text-left transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
              selected
                ? "border-primary bg-primary/5"
                : "border-input-token hover:bg-accent",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                selected ? "border-primary" : "border-input-token",
              )}
            >
              {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm leading-5 font-medium text-foreground">
                {option.title}
              </span>
              <span className="block text-sm leading-5 text-muted-foreground">
                {option.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
