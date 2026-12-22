"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconLock } from "@/components/ui/Icons";
import { AFTER_DARK_ADS, useRotatingIndex } from "@/lib/after-dark/promo-ads";

/** After Dark bar under the storefront header: a dark candlelit band whose line rotates through the adverts. */
export function AfterDarkDiscreetStrip() {
  const pathname = usePathname();
  const [paused, setPaused] = useState(false);
  const [active] = useRotatingIndex(AFTER_DARK_ADS.length, 3500, paused);
  if (pathname.startsWith("/after-dark")) return null;

  return (
    <Link
      href="/after-dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="kay-ad-strip group block border-b border-[#e8a24a]/20"
      style={{
        background:
          "radial-gradient(ellipse 30% 200% at 50% 50%, rgba(232,162,74,0.22), transparent 70%), linear-gradient(90deg, #0b0705, #1a0f0a 50%, #0b0705)",
      }}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-2 whitespace-nowrap px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#e8a24a] sm:gap-2.5 sm:py-2 sm:tracking-[0.2em]">
        <IconLock className="h-3 w-3 shrink-0 opacity-80" />
        <span className="hidden sm:inline">Kay After Dark ·</span>
        {/* Lines stacked in one cell: the active one slides in from below, the last one slides out the top. */}
        <span className="grid overflow-hidden">
          {AFTER_DARK_ADS.map((ad, i) => {
            const offset = (i - active + AFTER_DARK_ADS.length) % AFTER_DARK_ADS.length;
            return (
              <span
                key={ad.strip}
                aria-hidden={i !== active}
                className="text-center transition-[transform,opacity] duration-500 ease-out [grid-area:1/1] motion-reduce:transition-none"
                style={{
                  transform:
                    offset === 0 ? "translateY(0)" : offset === 1 ? "translateY(110%)" : "translateY(-110%)",
                  opacity: offset === 0 ? 1 : 0,
                }}
              >
                {ad.strip}
              </span>
            );
          })}
        </span>
        <span className="hidden h-px w-4 bg-[#e8a24a]/40 transition-all group-hover:w-7 group-hover:bg-[#e8a24a] sm:block" />
        <span className="font-semibold text-[#f6ead8] transition-colors group-hover:text-[#e8a24a]">
          <span className="hidden sm:inline">18+ · Step inside </span>→
        </span>
      </div>
    </Link>
  );
}
