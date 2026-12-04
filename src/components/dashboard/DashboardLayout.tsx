import Link from "next/link";
import type { ReactNode } from "react";
import type { UserRole } from "@/types/dashboard";
import type { DashboardNavItem } from "@/lib/dashboard/nav";

export { ADMIN_NAV, VENDOR_NAV } from "@/lib/dashboard/nav";
export type { DashboardNavIcon, DashboardNavItem } from "@/lib/dashboard/nav";

type Props = {
  children: ReactNode;
  title: string;
  /** One short line under the title. Keep it brief, or leave it out. */
  description?: string;
  /** Buttons on the right of the title (stack under it on phones). */
  actions?: ReactNode;
  /** A "← Back to …" link above the title, for detail pages. */
  back?: { href: string; label: string };
  /** Small tag after the title, e.g. a status. */
  badge?: ReactNode;
  /** @deprecated The sidebar now lives in the layout. Kept so old calls still compile. */
  role?: UserRole;
  /** @deprecated See role. */
  nav?: DashboardNavItem[];
  /** @deprecated No longer shown. */
  eyebrow?: string;
};

/** Page header + body. The sidebar, search and phone nav come from DashboardShell in the layout. */
export function DashboardLayout({ children, title, description, actions, back, badge }: Props) {
  return (
    <div className="min-w-0">
      <header className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {back && (
            <Link
              href={back.href}
              className="mb-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-kay-muted hover:text-kay-fg"
            >
              <span aria-hidden>←</span> {back.label}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-[26px] leading-tight tracking-tight text-kay-fg sm:text-[30px]">{title}</h1>
            {badge && typeof badge === "string" ? (
              <span className="rounded-full bg-kay-gold-light/60 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-kay-gold">
                {badge}
              </span>
            ) : (
              badge
            )}
          </div>
          {description && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-kay-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
      </header>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
