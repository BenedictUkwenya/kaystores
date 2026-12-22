"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconLock } from "@/components/ui/Icons";

/** After Dark entry under the storefront header: a dark candlelit band in every theme. */
export function AfterDarkDiscreetStrip() {
  const pathname = usePathname();
  if (pathname.startsWith("/after-dark")) return null;

  return (
    <Link
      href="/after-dark"
      className="kay-ad-strip group block border-b border-[#e8a24a]/20"
      style={{
        background:
          "radial-gradient(ellipse 30% 200% at 50% 50%, rgba(232,162,74,0.22), transparent 70%), linear-gradient(90deg, #0b0705, #1a0f0a 50%, #0b0705)",
      }}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-2 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap text-[#e8a24a] sm:gap-2.5 sm:py-2 sm:tracking-[0.2em]">
        <IconLock className="h-3 w-3 shrink-0 opacity-80" />
        <span>
          <span className="hidden sm:inline">Kay After Dark · </span>Spicier gifts for your partner
        </span>
        <span className="hidden h-px w-4 bg-[#e8a24a]/40 sm:block transition-all group-hover:w-7 group-hover:bg-[#e8a24a]" />
        <span className="font-semibold text-[#f6ead8] transition-colors group-hover:text-[#e8a24a]">
          <span className="hidden sm:inline">18+ · Step inside </span>→
        </span>
      </div>
    </Link>
  );
}
