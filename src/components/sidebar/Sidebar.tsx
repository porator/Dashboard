import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import appchargeLogo from "../../assets/appcharge-logo.svg";
import { XIcon } from "../icons";
import { NAV_SECTIONS, sectionIdForPath } from "./nav-config";
import { SidebarSection } from "./SidebarSection";
import { StoreSelector } from "./StoreSelector";
import { UserProfile } from "./UserProfile";
import { useSidebar } from "./SidebarContext";

/**
 * Floating card sidebar per Figma "Sidebar 08." (node 5091:5165):
 * 240px wide, 10px padding, 10px radius, #EDEDED border, #FAFAFA background,
 * shadow/lg, offset 10px from the viewport edges.
 *
 * On mobile (< md) the sidebar is an off-canvas drawer with a backdrop overlay.
 */
export function Sidebar() {
  const { pathname } = useLocation();
  const { mobileOpen, closeMobile } = useSidebar();

  const [expandedSection, setExpandedSection] = useState<string | null>(() =>
    sectionIdForPath(pathname),
  );

  useEffect(() => {
    const owner = sectionIdForPath(pathname);
    if (owner) setExpandedSection(owner);
  }, [pathname]);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  function toggleSection(id: string) {
    setExpandedSection((current) => (current === id ? null : id));
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-20 bg-black/40 transition-opacity duration-200 md:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeMobile}
        aria-hidden="true"
      />

      <aside
        className={`fixed top-[10px] bottom-[10px] left-[10px] z-30 flex w-[min(280px,calc(100vw-20px))] flex-col items-start rounded-[10px] border border-sidebar-card-border bg-sidebar p-[10px] shadow-(--shadow-sidebar) transition-transform duration-200 ease-in-out md:w-[240px] md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "max-md:-translate-x-[calc(100%+20px)]"
        }`}
      >
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobile}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-[8px] text-zinc-500 transition-colors hover:bg-sidebar-accent md:hidden"
        >
          <XIcon aria-hidden className="h-4 w-4" />
        </button>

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

        <div className="w-full shrink-0 pt-2">
          <UserProfile />
        </div>
      </aside>
    </>
  );
}
