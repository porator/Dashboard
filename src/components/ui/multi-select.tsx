import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "../../lib/utils";
import { CheckIcon, XIcon } from "../icons";

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Right-aligned secondary text on the option row (e.g. installed version). */
  detail?: string;
}

interface MultiSelectProps {
  id: string;
  options: MultiSelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Show "N selected" in the control instead of removable chips. */
  displayCount?: boolean;
  /** Render option rows with checkboxes instead of a checkmark. */
  checkboxes?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

/**
 * Design-system Multi Select: input-styled control holding removable
 * selection chips and an inline search field, over a filterable listbox.
 * Keyboard: type to search, arrows move, Enter toggles, Backspace removes
 * the last chip, Esc closes.
 */
export function MultiSelect({
  id,
  options,
  values,
  onChange,
  placeholder = "Select...",
  disabled,
  displayCount,
  checkboxes,
  ...aria
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [search]);

  function toggle(v: string) {
    onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
    setSearch("");
    inputRef.current?.focus();
  }

  function remove(v: string) {
    onChange(values.filter((x) => x !== v));
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (open && filtered[activeIndex]) toggle(filtered[activeIndex].value);
        break;
      case " ":
        // Space toggles the active option when not typing a search query.
        if (open && !search && filtered[activeIndex]) {
          e.preventDefault();
          toggle(filtered[activeIndex].value);
        }
        break;
      case "Backspace":
        if (!search && values.length > 0) remove(values[values.length - 1]);
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          e.stopPropagation(); // close the listbox, not the dialog
          setOpen(false);
          setSearch("");
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      {/* Control: chips + inline search */}
      <div
        onClick={() => {
          if (!disabled) {
            inputRef.current?.focus();
            setOpen(true);
          }
        }}
        className={cn(
          "flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-md border border-input-token bg-background px-2 py-1.5 text-sm focus-within:ring-2 focus-within:ring-ring/30",
          disabled && "cursor-not-allowed bg-muted opacity-70",
        )}
      >
        {displayCount && values.length > 0 && (
          <span className="text-sm whitespace-nowrap text-foreground">
            {values.length} selected
          </span>
        )}
        {!displayCount && values.map((v) => {
          const option = options.find((o) => o.value === v);
          return (
            <span
              key={v}
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs leading-none text-secondary-foreground"
            >
              {option?.label ?? v}
              <button
                type="button"
                aria-label={`Remove ${option?.label ?? v}`}
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  remove(v);
                }}
                className="rounded-full text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                <XIcon aria-hidden className="h-3 w-3" />
              </button>
            </span>
          );
        })}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && filtered[activeIndex] ? `${listboxId}-${activeIndex}` : undefined
          }
          disabled={disabled}
          value={search}
          placeholder={values.length === 0 ? placeholder : undefined}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-[80px] flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          {...aria}
        />
      </div>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          className="absolute top-full left-0 z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border-token bg-background p-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-2 py-1.5 text-sm text-muted-foreground">No results</li>
          ) : (
            filtered.map((option, i) => {
              const selected = values.includes(option.value);
              return (
                <li
                  key={option.value}
                  id={`${listboxId}-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseDown={(e) => e.preventDefault()} // keep input focus
                  onClick={() => toggle(option.value)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground",
                    i === activeIndex && "bg-accent",
                  )}
                >
                  {checkboxes ? (
                    <span
                      aria-hidden
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-input-token bg-background",
                        selected && "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {selected && <CheckIcon className="h-3 w-3" />}
                    </span>
                  ) : (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {selected && <CheckIcon aria-hidden className="h-4 w-4" />}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.detail && (
                    <span className="ml-auto shrink-0 text-muted-foreground">
                      {option.detail}
                    </span>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
