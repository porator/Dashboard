import type { ReactNode } from "react";

/**
 * Chip per the design system (variant=flat, size=sm): pill radius,
 * 8px x 6px padding, 12px text with leading-none, semantic color-500 text
 * on a 20%-opacity background of the same color. Also renders outline
 * badges (border tone + optional leading icon in the label).
 */
export function Chip({ label, tone }: { label: ReactNode; tone: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-xs leading-none font-normal whitespace-nowrap ${tone}`}
    >
      {label}
    </span>
  );
}
