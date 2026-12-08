export type DashboardNavIcon =
  | "home"
  | "users"
  | "orders"
  | "store"
  | "tag"
  | "import"
  | "percent"
  | "wallet"
  | "concierge"
  | "support"
  | "settings"
  | "chart"
  | "package"
  | "bag"
  | "sparkle"
  | "mail";

export type DashboardNavItem = {
  href: string;
  label: string;
  exact?: boolean;
  attentionLabel?: string;
  icon?: DashboardNavIcon;
  group?: string;
  /** Extra path prefixes that should highlight this item (e.g. its job pages). */
  alsoActive?: string[];
  /** Words the command palette should also match on. */
  keywords?: string;
  /** Shown in the phone tab bar. */
  mobileTab?: boolean;
};

export const ADMIN_NAV: DashboardNavItem[] = [
  {
    href: "/admin",
    label: "Today",
    exact: true,
    icon: "home",
    group: "Work",
    attentionLabel: "jobs waiting on you",
    keywords: "dashboard home inbox to do",
    mobileTab: true,
  },
  {
    href: "/admin/gifts",
    label: "Gift orders",
    icon: "bag",
    group: "Work",
    alsoActive: ["/admin/jobs/gift", "/admin/orders"],
    attentionLabel: "gift orders waiting on you",
    keywords: "orders shop purchases",
    mobileTab: true,
  },
  {
    href: "/admin/kitchen",
    label: "Kay Kitchen",
    icon: "package",
    group: "Work",
    alsoActive: ["/admin/jobs/kitchen", "/admin/table"],
    attentionLabel: "kitchen requests waiting on you",
    keywords: "table cakes food requests",
  },
  {
    href: "/admin/concierge",
    label: "Concierge",
    icon: "concierge",
    group: "Work",
    alsoActive: ["/admin/jobs/concierge"],
    attentionLabel: "concierge requests waiting on you",
    keywords: "sourcing requests",
  },
  {
    href: "/admin/support",
    label: "Messages",
    icon: "support",
    group: "Work",
    attentionLabel: "messages need a reply",
    keywords: "support chat inbox",
    mobileTab: true,
  },
  {
    href: "/admin/feedback",
    label: "Feedback",
    icon: "sparkle",
    group: "Work",
    keywords: "suggestions bugs ideas",
  },
  {
    href: "/admin/vendors",
    label: "Vendors",
    icon: "store",
    group: "People",
    keywords: "sellers applications invites boutiques",
  },
  { href: "/admin/users", label: "Users", icon: "users", group: "People", keywords: "customers admins accounts roles" },
  {
    href: "/admin/announcements",
    label: "Announcements",
    icon: "mail",
    group: "People",
    keywords: "email broadcast newsletter message everyone vendors december prices",
  },
  {
    href: "/admin/payouts",
    label: "Payouts",
    icon: "wallet",
    group: "Money",
    attentionLabel: "payouts to review",
    keywords: "withdrawals wallet",
  },
  { href: "/admin/pricing", label: "Kay's margin", icon: "percent", group: "Money", keywords: "pricing markup commission" },
  {
    href: "/admin/products",
    label: "Products",
    icon: "tag",
    group: "Catalogue",
    keywords: "catalogue items stock",
  },
  { href: "/admin/kay", label: "Kay featured", icon: "concierge", group: "Catalogue", keywords: "featured picks" },
  {
    href: "/admin/storefront",
    label: "Home page",
    icon: "home",
    group: "Catalogue",
    keywords: "storefront carousel picked for you christmas season theme",
  },
  { href: "/admin/analytics", label: "Analytics", icon: "chart", group: "Insights", keywords: "stats reports posthog" },
  { href: "/admin/hubs", label: "Hubs & shipping", icon: "settings", group: "Settings", keywords: "delivery logistics" },
];

/** Pages that aren't in the sidebar but should still turn up in search. */
export const ADMIN_EXTRA_PAGES: DashboardNavItem[] = [
  { href: "/admin/products/new", label: "Add a product", icon: "tag", keywords: "new create" },
  { href: "/admin/products/import", label: "Import products", icon: "import", keywords: "csv upload bulk" },
  { href: "/admin/vendors/applications", label: "Vendor applications", icon: "store", keywords: "apply review" },
  { href: "/admin/vendors/invites", label: "Vendor invites", icon: "store", keywords: "invite" },
];

export const VENDOR_NAV: DashboardNavItem[] = [
  {
    href: "/vendor",
    label: "Your jobs",
    exact: true,
    icon: "home",
    alsoActive: ["/vendor/jobs"],
    attentionLabel: "jobs to do",
    mobileTab: true,
  },
  { href: "/vendor/products", label: "Products", icon: "tag", mobileTab: true },
  { href: "/vendor/wallet", label: "Wallet", icon: "wallet", mobileTab: true },
  { href: "/vendor/settings", label: "Settings", icon: "settings", mobileTab: true },
];

export const VENDOR_EXTRA_PAGES: DashboardNavItem[] = [
  { href: "/vendor/products/new", label: "Add a product", icon: "tag", keywords: "new create" },
  { href: "/vendor/wallet/withdraw", label: "Withdraw", icon: "wallet", keywords: "payout cash out" },
];

export function isNavActive(pathname: string, item: DashboardNavItem) {
  if (item.alsoActive?.some((prefix) => pathname.startsWith(prefix))) return true;
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
