"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconLock } from "@/components/ui/Icons";

/** After Dark entry under the storefront header, shown in light and dark mode alike. */
export function AfterDarkDiscreetStrip() {
  const pathname = usePathname();
  if (pathname.startsWith("/after-dark")) return null;

  return (
    <div className="kay-ad-strip border-b border-kay-gold/15 bg-gradient-to-r from-transparent via-kay-surface/80 to-transparent">
      <div className="mx-auto flex max-w-[1440px] justify-center px-4 py-2 sm:px-12 lg:px-16 xl:px-20">
        <Link
          href="/after-dark"
          className="group inline-flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-kay-gold/85 transition-colors hover:text-kay-gold"
        >
          <IconLock className="h-3 w-3 shrink-0 opacity-70" />
          <span>Kay After Dark · The intimate edit</span>
          <span className="h-px w-4 bg-kay-gold/30 transition-all group-hover:w-6 group-hover:bg-kay-gold/60" />
          <span className="text-kay-subtle transition-colors group-hover:text-kay-gold/90">
            18+ · Visit
          </span>
        </Link>
      </div>
    </div>
  );
}
