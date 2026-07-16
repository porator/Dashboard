import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { CheckIcon, CirclePlusIcon } from "../icons";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  /** Accessible label for the combobox and its listbox */
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}

/**
 * Single-select filter per the design system "Filter v2" trigger (32px,
 * dashed border, 12px medium text, circle-plus icon) with a shadcn-style
 * listbox popover. Keyboard: arrows/Home/End move, Enter selects, Esc closes.
 */
export function FilterSelect({ label, options, value, onChange }: FilterSelectProps) {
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
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={label}
        aria-activedescendant={open ? `${listboxId}-${activeIndex}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className="flex h-8 items-center gap-2 rounded-[6px] border border-dashed border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-900 transition-colors duration-150 hover:bg-zinc-50"
      >
        <span>{selected?.label}</span>
        <CirclePlusIcon aria-hidden className="h-4 w-4" />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="absolute top-full left-0 z-20 mt-1 min-w-[200px] rounded-[6px] border border-zinc-200 bg-white p-1 shadow-lg"
        >
          {options.map((option, i) => (
            <li
              key={option.value}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={option.value === value}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => select(option.value)}
              className={`flex cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm text-zinc-900 ${
                i === activeIndex ? "bg-zinc-100" : ""
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {option.value === value && <CheckIcon aria-hidden className="h-4 w-4" />}
              </span>
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
