"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import type { UserRole } from "@/types/dashboard";
import {
  ADMIN_EXTRA_PAGES,
  ADMIN_NAV,
  VENDOR_EXTRA_PAGES,
  VENDOR_NAV,
  isNavActive,
  type DashboardNavItem,
} from "@/lib/dashboard/nav";
import type { DashboardNavAttention } from "@/lib/dashboard/nav-attention";
import { NavAttention, useDashboardNavAttention } from "@/components/dashboard/DashboardNavAttention";
import { NavIcon } from "@/components/dashboard/shell/NavIcon";
import { NavProgress } from "@/components/dashboard/shell/NavProgress";
import { CommandPalette } from "@/components/dashboard/shell/CommandPalette";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Spinner } from "@/components/ui/Spinner";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { IconArrowRight, IconSearch, IconUser, IconX } from "@/components/ui/Icons";

type Props = {
  role: Extract<UserRole, "admin" | "vendor">;
  userName: string | null;
  userEmail: string | null;
  children: ReactNode;
};

function initials(name: string | null, email: string | null) {
  const source = (name || email || "K").trim();
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "K") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** Spinner that replaces the badge while this link's page is loading. */
function LinkPending({ children }: { children?: ReactNode }) {
  const { pending } = useLinkStatus();
  if (pending) return <Spinner className="ml-2 h-3.5 w-3.5 shrink-0 text-kay-gold" label="Loading" />;
  return <>{children}</>;
}

function TabPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-kay-surface-elevated">
      <Spinner className="h-4 w-4 text-kay-gold" label="Loading" />
    </span>
  );
}

function SidebarLink({
  item,
  active,
  attention,
  onNavigate,
}: {
  item: DashboardNavItem;
  active: boolean;
  attention: DashboardNavAttention;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
        active ? "bg-kay-fg text-kay-bg" : "text-kay-muted hover:bg-kay-surface hover:text-kay-fg"
      }`}
    >
      <span className={active ? "text-kay-gold" : "text-kay-subtle group-hover:text-kay-fg"}>
        <NavIcon name={item.icon} />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <LinkPending>
        <NavAttention
          value={attention[item.href]}
          active={active}
          label={item.attentionLabel ?? `${item.label} need you`}
        />
      </LinkPending>
    </Link>
  );
}

function NavList({
  nav,
  pathname,
  attention,
  onNavigate,
}: {
  nav: DashboardNavItem[];
  pathname: string;
  attention: DashboardNavAttention;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {nav.map((item, index) => {
        const showGroup = item.group && item.group !== nav[index - 1]?.group;
        return (
          <li key={item.href}>
            {showGroup && (
              <p className={`px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-kay-subtle ${index === 0 ? "" : "pt-4"}`}>
                {item.group}
              </p>
            )}
            <SidebarLink
              item={item}
              active={isNavActive(pathname, item)}
              attention={attention}
              onNavigate={onNavigate}
            />
          </li>
        );
      })}
    </ul>
  );
}

function SearchButton({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex h-10 w-10 items-center justify-center rounded-full text-kay-fg hover:bg-kay-surface"
        aria-label="Search"
      >
        <IconSearch className="h-[18px] w-[18px]" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-full items-center gap-2.5 rounded-xl border border-kay-border-light bg-kay-bg px-3 text-[13px] text-kay-subtle transition-colors hover:border-kay-border hover:text-kay-muted"
    >
      <IconSearch className="h-4 w-4" />
      <span className="flex-1 text-left">Search…</span>
      <kbd className="hidden rounded-md border border-kay-border-light px-1.5 text-[10px] font-medium lg:inline">Ctrl K</kbd>
    </button>
  );
}

function AccountBlock({
  userName,
  userEmail,
  role,
}: {
  userName: string | null;
  userEmail: string | null;
  role: Props["role"];
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const supabase = createBrowserSupabase();
    await supabase?.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="border-t border-kay-border-light p-3">
      <div className="flex items-center gap-3 px-1">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-kay-fg text-[12px] font-semibold text-kay-gold">
          {initials(userName, userEmail)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-kay-fg">{userName || (role === "admin" ? "Admin" : "Vendor")}</p>
          {userEmail && <p className="truncate text-[11px] text-kay-muted">{userEmail}</p>}
        </div>
        <ThemeToggle />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <Link href="/" className="flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-medium text-kay-muted hover:bg-kay-surface hover:text-kay-fg">
          Shop <IconArrowRight className="h-3 w-3 -rotate-45" />
        </Link>
        <Link href="/account" className="flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-medium text-kay-muted hover:bg-kay-surface hover:text-kay-fg">
          <IconUser className="h-3.5 w-3.5" /> Account
        </Link>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="flex h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium text-kay-muted hover:bg-kay-surface hover:text-kay-fg disabled:opacity-60"
        >
          {signingOut && <Spinner className="h-3 w-3" />}
          Sign out
        </button>
      </div>
    </div>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function MobileTab({ item, active, attention }: { item: DashboardNavItem; active: boolean; attention: DashboardNavAttention }) {
  const value = attention[item.href];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-medium ${
        active ? "text-kay-fg" : "text-kay-subtle"
      }`}
    >
      <span className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-kay-gold-light/60 text-kay-fg" : ""}`}>
        <NavIcon name={item.icon} className="h-[19px] w-[19px]" />
        {typeof value === "number" && value > 0 ? (
          <span className="absolute -right-0.5 -top-1 min-w-[16px] rounded-full bg-kay-gold px-1 text-center text-[9px] font-semibold leading-[16px] text-[#111111]">
            {value > 99 ? "99+" : value}
          </span>
        ) : value === true ? (
          <span className="absolute right-1.5 top-0.5 h-2 w-2 rounded-full bg-kay-gold" />
        ) : null}
        <TabPending />
      </span>
      <span className="max-w-full truncate px-1">{item.label}</span>
    </Link>
  );
}

export function DashboardShell({ role, userName, userEmail, children }: Props) {
  const pathname = usePathname();
  const attention = useDashboardNavAttention();
  // The drawer remembers the page it was opened on, so it closes itself after navigating.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const setDrawerOpen = (open: boolean) => setDrawerPath(open ? pathname : null);
  const [searchOpen, setSearchOpen] = useState(false);

  const nav = role === "admin" ? ADMIN_NAV : VENDOR_NAV;
  const pages = role === "admin" ? [...ADMIN_NAV, ...ADMIN_EXTRA_PAGES] : [...VENDOR_NAV, ...VENDOR_EXTRA_PAGES];
  const tabs = nav.filter((item) => item.mobileTab).slice(0, 4);
  const moreAttention = nav.some((item) => !item.mobileTab && attention[item.href]);
  const homeHref = role === "admin" ? "/admin" : "/vendor";

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  // Ctrl/⌘ K or "/" opens search.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearchOpen((o) => !o);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // No body scroll behind the drawer.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const brand = (
    <div className="flex items-center gap-2.5">
      <Logo size="sm" href={homeHref} label="Kay — dashboard home" />
      <span className="rounded-md bg-kay-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-kay-gold">
        {role === "admin" ? "Admin" : "Vendor"}
      </span>
    </div>
  );

  return (
    <div className="kay-dashboard min-h-dvh w-full bg-kay-bg">
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>

      {/* Desktop sidebar: always there, never reloads. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-kay-border-light bg-kay-surface-elevated lg:flex">
        <div className="flex h-16 shrink-0 items-center px-5">{brand}</div>
        <div className="px-3 pb-3">
          <SearchButton onClick={() => setSearchOpen(true)} />
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4" aria-label="Dashboard">
          <NavList nav={nav} pathname={pathname} attention={attention} />
        </nav>
        <AccountBlock userName={userName} userEmail={userEmail} role={role} />
      </aside>

      {/* Phone / tablet top bar. */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-kay-border-light bg-kay-surface-elevated/95 px-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full text-kay-fg hover:bg-kay-surface"
          aria-label="Open menu"
        >
          <MenuIcon />
        </button>
        <div className="flex-1">{brand}</div>
        <SearchButton compact onClick={() => setSearchOpen(true)} />
      </header>

      <main className="min-w-0 lg:pl-[248px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">{children}</div>
      </main>

      {/* Phone tab bar for the places used most. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-kay-border-light bg-kay-surface-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Quick links"
      >
        {tabs.map((item) => (
          <MobileTab key={item.href} item={item} active={isNavActive(pathname, item)} attention={attention} />
        ))}
        {nav.length > tabs.length && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-medium text-kay-subtle"
          >
            <span className="relative flex h-7 w-12 items-center justify-center">
              <MenuIcon />
              {moreAttention && <span className="absolute right-2 top-0.5 h-2 w-2 rounded-full bg-kay-gold" />}
            </span>
            More
          </button>
        )}
      </nav>

      {/* Phone menu drawer. */}
      <div className={`fixed inset-0 z-[60] lg:hidden ${drawerOpen ? "" : "pointer-events-none"}`} aria-hidden={!drawerOpen}>
        <button
          type="button"
          tabIndex={drawerOpen ? 0 : -1}
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
          aria-label="Close menu"
        />
        <div
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col bg-kay-surface-elevated shadow-2xl transition-transform duration-200 ease-out ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          role="dialog"
          aria-label="Menu"
        >
          <div className="flex h-14 shrink-0 items-center justify-between pl-5 pr-2">
            {brand}
            <button
              type="button"
              tabIndex={drawerOpen ? 0 : -1}
              onClick={() => setDrawerOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-kay-fg hover:bg-kay-surface"
              aria-label="Close menu"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
          <div className="px-3 pb-3">
            <SearchButton
              onClick={() => {
                setDrawerOpen(false);
                setSearchOpen(true);
              }}
            />
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4" aria-label="Dashboard">
            <NavList nav={nav} pathname={pathname} attention={attention} />
          </nav>
          <AccountBlock userName={userName} userEmail={userEmail} role={role} />
        </div>
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={closeSearch}
        pages={pages}
        searchEndpoint={role === "admin" ? "/api/admin/search" : undefined}
        placeholder={role === "admin" ? undefined : "Jump to a page…"}
      />
    </div>
  );
}
