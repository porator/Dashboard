import appchargeLogo from "../../assets/appcharge-logo.svg";
import { MenuIcon } from "../icons";
import { useSidebar } from "./SidebarContext";

export function MobileHeader() {
  const { openMobile } = useSidebar();

  return (
    <header className="sticky top-0 z-10 flex shrink-0 items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 md:hidden">
      <button
        type="button"
        aria-label="Open navigation menu"
        onClick={openMobile}
        className="flex h-9 w-9 items-center justify-center rounded-[8px] text-zinc-700 transition-colors hover:bg-zinc-100"
      >
        <MenuIcon aria-hidden className="h-5 w-5" />
      </button>
      <img src={appchargeLogo} alt="Appcharge" className="h-[18px] w-[90px]" />
    </header>
  );
}
