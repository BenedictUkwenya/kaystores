import type { ComponentType } from "react";
import type { DashboardNavIcon } from "@/lib/dashboard/nav";
import {
  IconBag,
  IconChart,
  IconConcierge,
  IconHome,
  IconImport,
  IconMail,
  IconOrders,
  IconPackage,
  IconPercent,
  IconSettings,
  IconSparkle,
  IconStore,
  IconSupport,
  IconTag,
  IconUsers,
  IconWallet,
} from "@/components/ui/Icons";

const NAV_ICONS: Record<DashboardNavIcon, ComponentType<{ className?: string }>> = {
  home: IconHome,
  users: IconUsers,
  orders: IconOrders,
  store: IconStore,
  tag: IconTag,
  import: IconImport,
  percent: IconPercent,
  wallet: IconWallet,
  concierge: IconConcierge,
  support: IconSupport,
  settings: IconSettings,
  chart: IconChart,
  package: IconPackage,
  bag: IconBag,
  sparkle: IconSparkle,
  mail: IconMail,
};

export function NavIcon({ name, className = "h-[18px] w-[18px]" }: { name?: DashboardNavIcon; className?: string }) {
  if (!name) return null;
  const Icon = NAV_ICONS[name];
  return <Icon className={className} />;
}
