import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { EllipsisVerticalIcon } from "../icons";

export interface KebabMenuItem {
  label: string;
  onSelect: () => void;
}

/**
 * Row-actions kebab (⋮) menu. Fully keyboard navigable: arrows move focus,
 * Enter/Space select, Esc closes and refocuses the trigger. Clicks are
 * stopped from propagating so row navigation isn't triggered.
 */
export function KebabMenu({ label, items }: { label: string; items: KebabMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function close(refocus = false) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    const focused = itemRefs.current.findIndex((el) => el === document.activeElement);
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case "ArrowDown":
        e.preventDefault();
        itemRefs.current[Math.min(items.length - 1, focused + 1)]?.focus();
        break;
      case "ArrowUp":
        e.preventDefault();
        itemRefs.current[Math.max(0, focused - 1)]?.focus();
        break;
      case "Home":
        e.preventDefault();
        itemRefs.current[0]?.focus();
        break;
      case "End":
        e.preventDefault();
        itemRefs.current[items.length - 1]?.focus();
        break;
      case "Tab":
        close();
        break;
    }
  }

  // Keep every interaction inside the cell — row click must not fire.
  function stop(e: ReactMouseEvent) {
    e.stopPropagation();
  }

  return (
    <div ref={rootRef} className="relative" onClick={stop}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-[6px] text-zinc-900 transition-colors duration-150 hover:bg-zinc-100"
      >
        <EllipsisVerticalIcon aria-hidden className="h-4 w-4" />
      </button>

      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 z-20 mt-1 min-w-[160px] rounded-[6px] border border-zinc-200 bg-white p-1 shadow-lg"
        >
          {items.map((item, i) => (
            <li key={item.label} role="none">
              <button
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onSelect();
                  close(true);
                }}
                className="w-full rounded-[4px] px-2 py-1.5 text-left text-sm text-zinc-900 hover:bg-zinc-100 focus:bg-zinc-100 focus:outline-none"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
