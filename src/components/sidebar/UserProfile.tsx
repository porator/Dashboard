import { ChevronsUpDownIcon } from "../icons";

/**
 * Sidebar / SidebarMenuButton (Figma 5091:5206): 32px sky-300 avatar with
 * 10px radius and initials, 14px semibold name over 12px role,
 * chevrons-up-down trailing.
 */
export function UserProfile() {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-[8px] p-2 text-left transition-colors duration-150 hover:bg-sidebar-accent"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-sky-300 text-sm leading-5 font-normal text-sidebar-foreground">
        DH
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sidebar-foreground">
        <span className="truncate text-sm leading-none font-semibold">
          Daniel Hershkovits
        </span>
        <span className="truncate text-xs leading-none font-normal">
          Project Owner
        </span>
      </span>
      <ChevronsUpDownIcon className="h-4 w-4 shrink-0" />
    </button>
  );
}
