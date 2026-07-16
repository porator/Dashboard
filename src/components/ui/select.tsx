import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "../../lib/utils";
import { CheckIcon, ChevronDownIcon } from "../icons";

export interface SelectOption {
  value: string;
  label: string;
  /** Right-aligned secondary text on the option row and trigger (e.g. "#140"). */
  detail?: string;
}

interface SelectProps {
  id: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

/**
 * Design-system single Select (shadcn select pattern): input-styled trigger,
 * listbox popover with checkmark on the selected option, full keyboard
 * support (arrows/Home/End/Enter/Esc).
 */
export function Select({
  id,
  options,
  value,
  onChange,
  placeholder = "Select...",
  disabled,
  ...aria
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function openList() {
    setActiveIndex(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function select(v: string) {
    onChange(v);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break;
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => Math.min(options.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        select(options[activeIndex].value);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        type="button"
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={open ? `${listboxId}-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input-token bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
          selected ? "text-foreground" : "text-muted-foreground",
        )}
        {...aria}
      >
        {selected ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="truncate">{selected.label}</span>
            {selected.detail && (
              <span className="ml-auto shrink-0 text-muted-foreground">{selected.detail}</span>
            )}
          </span>
        ) : (
          <span className="truncate">{placeholder}</span>
        )}
        <ChevronDownIcon aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute top-full left-0 z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border-token bg-background p-1 shadow-lg"
        >
          {options.map((option, i) => (
            <li
              key={option.value}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={option.value === value}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => select(option.value)}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground",
                i === activeIndex && "bg-accent",
              )}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {option.value === value && <CheckIcon aria-hidden className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {option.detail && (
                <span className="ml-auto shrink-0 text-muted-foreground">{option.detail}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
