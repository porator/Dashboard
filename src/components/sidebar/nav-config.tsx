import type { ReactNode } from "react";
import {
  BadgeCheckIcon,
  BadgeDollarSignIcon,
  BoxIcon,
  ChartColumnIcon,
  CreditCardIcon,
  FlaskIcon,
  GlobeIcon,
  ImageIcon,
  SendIcon,
  SettingsGearIcon,
  SquareTerminalIcon,
  TicketPercentIcon,
  UsersIcon,
} from "../icons";

export interface NavChild {
  label: string;
  path: string;
  /** Omitted for text-only sub-items (e.g. the Offers section) */
  icon?: ReactNode;
}

/**
 * An accordion section, matching the design system's "Sidebar Item"
 * components: the section header is the group label (Management, Studio, …)
 * and the children are the icon + label menu sub-items.
 */
export interface NavSection {
  id: string;
  label: string;
  children: NavChild[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: "management",
    label: "Management",
    children: [
      { label: "Analytics", path: "/analytics", icon: <CreditCardIcon /> },
      { label: "Players", path: "/players", icon: <UsersIcon /> },
      { label: "Pricing", path: "/pricing", icon: <BadgeDollarSignIcon /> },
      { label: "Coupons", path: "/coupons", icon: <TicketPercentIcon /> },
      { label: "Translations", path: "/translations", icon: <GlobeIcon /> },
      { label: "Settings", path: "/settings", icon: <SettingsGearIcon /> },
    ],
  },
  {
    id: "studio",
    label: "Studio",
    children: [
      { label: "Builder", path: "/builder", icon: <CreditCardIcon /> },
      { label: "Template Studio", path: "/template-studio", icon: <UsersIcon /> },
      { label: "Products", path: "/products", icon: <BadgeDollarSignIcon /> },
      { label: "Offers Design", path: "/offers-design", icon: <BadgeCheckIcon /> },
      { label: "Badges", path: "/badges", icon: <ImageIcon /> },
      { label: "Assets Library", path: "/assets-library", icon: <SquareTerminalIcon /> },
    ],
  },
  {
    id: "offers",
    label: "Offers",
    children: [
      { label: "Bundles", path: "/bundles" },
      { label: "Promotions", path: "/promotions" },
      { label: "Triggered Popups", path: "/triggered-popups" },
      { label: "Reward Calendar", path: "/reward-calendar" },
      { label: "Daily Bonus", path: "/daily-bonus" },
      { label: "Rolling", path: "/rolling" },
      { label: "Progress bar", path: "/progress-bar" },
    ],
  },
  {
    id: "app-direct",
    label: "App Direct",
    children: [
      { label: "Builds", path: "/app-direct/builds", icon: <BoxIcon /> },
      { label: "Testers", path: "/app-direct/testers", icon: <UsersIcon /> },
      { label: "Test Releases", path: "/app-direct/test-releases", icon: <FlaskIcon /> },
      { label: "Public Releases", path: "/app-direct/public-releases", icon: <SendIcon /> },
      { label: "Stats", path: "/app-direct/stats", icon: <ChartColumnIcon /> },
      { label: "Settings", path: "/app-direct/settings", icon: <SettingsGearIcon /> },
    ],
  },
];

/** Landing page: App Direct is the section open by default. */
export const DEFAULT_PATH = "/app-direct/builds";

/** The accordion section (if any) that owns the given pathname. */
export function sectionIdForPath(pathname: string): string | null {
  for (const section of NAV_SECTIONS) {
    if (section.children.some((child) => pathname.startsWith(child.path))) {
      return section.id;
    }
  }
  return null;
}
