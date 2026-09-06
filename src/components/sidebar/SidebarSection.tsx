import { NavLink, useLocation } from "react-router-dom";
import { ChevronDownIcon } from "../icons";
import type { NavSection } from "./nav-config";
import { useSidebar } from "./SidebarContext";

interface SidebarSectionProps {
  section: NavSection;
  expanded: boolean;
  onToggle: (id: string) => void;
}

/**
 * Accordion section built from the design system components
 * "Sidebar Item / Collaps" (5097:7006) and "Sidebar Item / Expend" (5097:7007):
 * a 32px SidebarGroupLabel header (12px/16px medium, opacity-70, accent bg
 * when expanded) over a SidebarMenuSub list (28px rows, 16px icons, 14px text,
 * 4px gap, 24px inset with a border rail at 16px).
 */
export function SidebarSection({ section, expanded, onToggle }: SidebarSectionProps) {
  const { pathname } = useLocation();
  const { closeMobile } = useSidebar();
  // When an expanded section contains the active page, the child's highlight
  // is enough — the header drops its selected (accent) state.
  const containsActive = section.children.some((child) =>
    pathname.startsWith(child.path),
  );
  const headerSelected = expanded && !containsActive;

  return (
    <li className="w-full px-2 py-0">
      <button
        type="button"
        onClick={() => onToggle(section.id)}
        aria-expanded={expanded}
        aria-controls={`section-${section.id}`}
        className={`flex h-8 w-full items-center justify-between rounded-[8px] px-2 opacity-70 transition-colors duration-150 hover:opacity-100 ${
          headerSelected
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent"
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-left text-xs leading-4 font-medium">
          {section.label}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 transition-transform duration-[220ms] ease-in-out ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        id={`section-${section.id}`}
        className="grid transition-[grid-template-rows] duration-[220ms] ease-in-out"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <ul className="relative mt-1 flex flex-col gap-1 px-6 py-0 before:absolute before:top-0 before:bottom-0 before:left-4 before:w-px before:bg-sidebar-border">
            {section.children.map((child) => (
              <li key={child.path} className="w-full">
                <NavLink
                  to={child.path}
                  tabIndex={expanded ? 0 : -1}
                  onClick={closeMobile}
                  className={({ isActive }) =>
                    `flex h-7 w-full items-center gap-2 rounded-[8px] px-2 transition-colors duration-150 ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent"
                    }`
                  }
                >
                  {child.icon && (
                    <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{child.icon}</span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm leading-none font-normal">
                    {child.label}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}
