"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { IconLock } from "@/components/ui/Icons";
import { AFTER_DARK_ADS, useRotatingIndex } from "@/lib/after-dark/promo-ads";
import "./after-dark-promo.css";

const CANDLES = [
  { left: "18%", width: 46, height: 120, delay: "0s" },
  { left: "48%", width: 58, height: 170, delay: "0.7s" },
  { left: "76%", width: 40, height: 90, delay: "1.3s" },
];

const EMBERS = [
  { left: "22%", delay: "0s", drift: "18px" },
  { left: "35%", delay: "1.8s", drift: "-10px" },
  { left: "50%", delay: "3.1s", drift: "14px" },
  { left: "62%", delay: "0.9s", drift: "-16px" },
  { left: "78%", delay: "2.4s", drift: "10px" },
  { left: "44%", delay: "4.2s", drift: "-6px" },
];

const TEASERS = ["Perfumes", "Silks & lace", "Sensual gifts", "For couples"];
const PROMISES = ["Plain, unbranded packaging", "Sender name kept private", "18+ only"];

/** Candlelit homepage advert that draws shoppers into Kay After Dark. */
export function AfterDarkPromo() {
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useRotatingIndex(AFTER_DARK_ADS.length, 5000, paused);
  const touchX = useRef<number | null>(null);
  const step = (by: number) =>
    setActive((i) => (i + by + AFTER_DARK_ADS.length) % AFTER_DARK_ADS.length);

  return (
    <section
      className="bg-kay-bg px-4 py-4 lg:px-10"
      aria-label="Kay After Dark"
      aria-roledescription="carousel"
    >
      <div
        className="relative mx-auto max-w-[1280px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => {
          touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchX.current;
          touchX.current = null;
          const end = e.changedTouches[0]?.clientX;
          if (start == null || end == null || Math.abs(end - start) < 40) return;
          step(end < start ? 1 : -1);
        }}
      >
      <Link
        href="/after-dark"
        className="adp adp-card group relative block overflow-hidden rounded-2xl border border-[#e8a24a]/25 transition-colors hover:border-[#e8a24a]/60"
        style={{ boxShadow: "0 30px 60px -30px rgba(0,0,0,0.6)" }}
      >
        {/* Candlelight scene: its own band on top on phones, the right half on wider screens. */}
        <div
          className="pointer-events-none relative z-0 h-[150px] w-full sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[48%]"
          aria-hidden
        >
          <div className="absolute inset-0 origin-bottom scale-[0.62] sm:scale-100">
          {CANDLES.map((c) => (
            <div key={c.left} className="absolute bottom-0" style={{ left: c.left }}>
              <div className="adp-halo" style={{ bottom: c.height - 80, animationDelay: c.delay }} />
              <div
                className="adp-candle"
                style={{ width: c.width, height: c.height, left: -c.width / 2 }}
              />
              <div className="adp-flame" style={{ bottom: c.height + 4, animationDelay: c.delay }} />
            </div>
          ))}
          {EMBERS.map((e) => (
            <span
              key={e.left + e.delay}
              className="adp-ember"
              style={{ left: e.left, animationDelay: e.delay, "--adp-drift": e.drift } as CSSProperties}
            />
          ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0705]/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-[#0b0705]" />
        </div>

        <div className="relative z-10 max-w-[620px] px-6 pb-8 pt-1 sm:px-10 sm:py-12 lg:py-14">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-[#e8a24a]/35 bg-black/40 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8a24a] backdrop-blur-sm sm:text-[11px]">
            <span className="adp-dot h-1.5 w-1.5 rounded-full bg-[#e8a24a]" />
            Now open · Kay After Dark
            <IconLock className="h-3 w-3 opacity-80" />
          </p>

          {/* Every advert sits in the same grid cell, so the card keeps the tallest one's height. */}
          <div className="mt-5 grid">
            {AFTER_DARK_ADS.map((ad, i) => (
              <div
                key={ad.strip}
                className="adp-slide [grid-area:1/1]"
                data-active={i === active}
                aria-hidden={i !== active}
              >
                <h2 className="font-serif text-[34px] leading-[1.05] text-[#f6ead8] sm:text-[46px] lg:text-[54px]">
                  {ad.title[0]}
                  <em className="adp-spice italic">{ad.title[1]}</em>
                  {ad.title[2]}
                </h2>
                <p className="mt-4 max-w-[460px] text-[15px] leading-relaxed text-[#f6ead8]/75 sm:text-[16px]">
                  {ad.body}
                </p>
              </div>
            ))}
          </div>

          <ul className="mt-5 flex flex-wrap gap-2">
            {TEASERS.map((t) => (
              <li
                key={t}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] text-[#f6ead8]/85"
              >
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="adp-cta inline-flex h-12 items-center justify-center rounded-full bg-[#e8a24a] px-7 text-[14px] font-semibold tracking-wide text-[#1a100a] transition-transform group-hover:scale-[1.03]">
              Step inside
              <span className="ml-2 transition-transform group-hover:translate-x-1">→</span>
            </span>
            <span className="text-[12px] text-[#f6ead8]/55">
              {PROMISES.join("  ·  ")}
            </span>
          </div>
        </div>
      </Link>

      <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5 sm:right-6 sm:top-6">
        {AFTER_DARK_ADS.map((ad, i) => (
          <button
            key={ad.strip}
            type="button"
            aria-label={`Show advert ${i + 1} of ${AFTER_DARK_ADS.length}`}
            aria-current={i === active}
            onClick={() => setActive(i)}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === active ? "w-6 bg-[#e8a24a]" : "w-1.5 bg-[#f6ead8]/35 hover:bg-[#f6ead8]/70"
            }`}
          />
        ))}
      </div>
      </div>
    </section>
  );
}
