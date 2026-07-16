import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import appchargeLogo from "../../assets/appcharge-logo.svg";
import { NAV_SECTIONS, sectionIdForPath } from "./nav-config";
import { SidebarSection } from "./SidebarSection";
import { StoreSelector } from "./StoreSelector";
import { UserProfile } from "./UserProfile";

/**
 * Floating card sidebar per Figma "Sidebar 08." (node 5091:5165):
 * 240px wide, 10px padding, 10px radius, #EDEDED border, #FAFAFA background,
 * shadow/lg, offset 10px from the viewport edges.
 */
export function Sidebar() {
  const { pathname } = useLocation();

  // Single source of truth for the accordion: at most one section id, or null.
  // Defaults to the section owning the current route.
  const [expandedSection, setExpandedSection] = useState<string | null>(() =>
    sectionIdForPath(pathname),
  );

  // Keep the section owning the active page open across navigations (covers
  // the initial "/" redirect and deep links). Clicking children of the open
  // section is a no-op here, so manual toggling is never fought.
  useEffect(() => {
    const owner = sectionIdForPath(pathname);
    if (owner) setExpandedSection(owner);
  }, [pathname]);

  function toggleSection(id: string) {
    setExpandedSection((current) => (current === id ? null : id));
  }

  return (
    <aside className="fixed top-[10px] bottom-[10px] left-[10px] z-10 flex w-[240px] flex-col items-start rounded-[10px] border border-sidebar-card-border bg-sidebar p-[10px] shadow-(--shadow-sidebar)">
      {/* SidebarHeader */}
      <div className="flex w-full shrink-0 flex-col gap-2 p-2">
        <div className="p-[10px]">
          <img
            src={appchargeLogo}
            alt="Appcharge"
            className="h-[22.2px] w-[111px]"
          />
        </div>
        <StoreSelector />
      </div>

      {/* SidebarContent */}
      <nav className="min-h-0 w-full flex-1 overflow-y-auto">
        <ul>
          {NAV_SECTIONS.map((section) => (
            <SidebarSection
              key={section.id}
              section={section}
              expanded={expandedSection === section.id}
              onToggle={toggleSection}
            />
          ))}
        </ul>
      </nav>

      {/* SidebarFooter */}
      <div className="w-full shrink-0 pt-2">
        <UserProfile />
      </div>
    </aside>
  );
}
