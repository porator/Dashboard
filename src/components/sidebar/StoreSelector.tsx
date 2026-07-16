import storeAvatar from "../../assets/store-avatar.png";
import { ChevronsUpDownIcon } from "../icons";

/**
 * Sidebar / SidebarMenuButton (Figma 5091:5178): 32px media asset with 10px
 * radius, 14px semibold title over 12px subtitle, chevrons-up-down trailing.
 */
export function StoreSelector() {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-[8px] p-2 text-left transition-colors duration-150 hover:bg-sidebar-accent"
    >
      <img
        src={storeAvatar}
        alt=""
        className="h-8 w-8 shrink-0 rounded-[10px] object-cover"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sidebar-foreground">
        <span className="truncate text-sm leading-none font-semibold">Store</span>
        <span className="truncate text-xs leading-none font-normal">
          Huuuge Casino
        </span>
      </span>
      <ChevronsUpDownIcon className="h-4 w-4 shrink-0" />
    </button>
  );
}
