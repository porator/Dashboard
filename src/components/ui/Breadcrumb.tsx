import { Fragment } from "react";
import { ChevronRightIcon } from "../icons";

export interface Crumb {
  label: string;
  /** Present on ancestor crumbs; the last crumb (current page) omits it */
  onNavigate?: () => void;
}

/**
 * Breadcrumb per the design system (shadcn breadcrumb): 14px/20 text,
 * muted ancestors (#71717a), foreground current page (#18181b),
 * chevron-right separators, 10px gaps.
 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2.5">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <Fragment key={item.label}>
              {i > 0 && (
                <ChevronRightIcon
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-neutral-600"
                />
              )}
              <li className="flex items-center">
                {isLast ? (
                  <span aria-current="page" className="text-sm text-zinc-900">
                    {item.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={item.onNavigate}
                    className="text-sm text-zinc-500 transition-colors duration-150 hover:text-zinc-900"
                  >
                    {item.label}
                  </button>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
