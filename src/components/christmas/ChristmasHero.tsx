"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FlipDigit } from "@/components/launch/FlipDigit";
import { IconArrowRight } from "@/components/ui/Icons";
import { burstFromElement } from "@/components/christmas/SeasonProvider";
import {
  CHRISTMAS_NOTES,
  countdownParts,
  countdownTarget,
  cutoffStillOpen,
  formatCutoff,
  type SeasonPhase,
} from "@/lib/season";

type Props = {
  phase: SeasonPhase;
  year: number;
  cutoff: string;
};

const COPY: Record<SeasonPhase, { top: string; shine: string; sub: string }> = {
  advent: {
    top: "Make their Christmas",
    shine: "unforgettable.",
    sub: "Luxury gifts, wrapped by hand and delivered to their door. Open today's advent door, shake a bauble, or unwrap the box. Something good is inside.",
  },
  christmas: {
    top: "Merry Christmas,",
    shine: "from Kay.",
    sub: "Thank you for letting us be part of your giving this year. Forgot someone? We won't tell.",
  },
  countdown: {
    top: "New year.",
    shine: "New reasons to gift.",
    sub: "Thank-yous, fresh starts and new-year treats. End the year on a beautiful note.",
  },
  newyear: {
    top: "Here's to",
    shine: "a beautiful year.",
    sub: "Start it the Kay way: thoughtful gifts, chosen with love, delivered with care.",
  },
};

const BAUBLES = [
  { left: "8%", len: 70, size: 46, tone: "berry", dur: "5.2s" },
  { left: "24%", len: 130, size: 34, tone: "gold", dur: "4.4s" },
  { left: "62%", len: 50, size: 30, tone: "ivory", dur: "4.8s" },
  { left: "78%", len: 110, size: 52, tone: "gold", dur: "5.8s" },
  { left: "92%", len: 60, size: 28, tone: "berry", dur: "4.1s" },
];

const STARS = [
  { l: "12%", t: "18%", d: "0s" },
  { l: "40%", t: "10%", d: "1.2s" },
  { l: "55%", t: "28%", d: "2.1s" },
  { l: "86%", t: "36%", d: "0.6s" },
  { l: "30%", t: "40%", d: "1.7s" },
  { l: "70%", t: "14%", d: "2.6s" },
  { l: "18%", t: "56%", d: "3.1s" },
  { l: "90%", t: "62%", d: "1.4s" },
];

function Countdown({ phase }: { phase: SeasonPhase }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (phase !== "advent" && phase !== "countdown") return null;
  const target = countdownTarget(now ?? undefined);
  const parts = target && now ? countdownParts(target.at, now) : null;
  const mounted = parts != null;
  return (
    <div className="mt-8" aria-label={target ? `Time ${target.label}` : undefined}>
      <div className="kay-xmas-countdown">
        <FlipDigit value={parts?.days ?? 0} label="Days" size="md" mounted={mounted} />
        <FlipDigit value={parts?.hours ?? 0} label="Hours" size="md" mounted={mounted} />
        <FlipDigit value={parts?.minutes ?? 0} label="Mins" size="md" mounted={mounted} />
        <FlipDigit value={parts?.seconds ?? 0} label="Secs" size="md" mounted={mounted} />
      </div>
      <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-kay-subtle">
        {phase === "advent" ? "until Christmas Day" : "until the New Year"}
      </p>
    </div>
  );
}

function Bauble({ b, index }: { b: (typeof BAUBLES)[number]; index: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [jingle, setJingle] = useState(0);
  function ring() {
    setJingle((n) => n + 1);
    burstFromElement(ref.current?.querySelector(".kay-xmas-bauble-ball") ?? null, 18);
  }
  return (
    <button
      ref={ref}
      type="button"
      onClick={ring}
      onMouseEnter={() => setJingle((n) => n + 1)}
      className={`kay-xmas-bauble kay-xmas-bauble--${b.tone}`}
      style={
        {
          left: b.left,
          "--len": `${b.len}px`,
          "--size": `${b.size}px`,
          "--dur": b.dur,
          "--delay": `${index * -0.9}s`,
        } as React.CSSProperties
      }
      aria-label="Ring the bauble"
    >
      <span key={jingle} className={`kay-xmas-bauble-swing${jingle ? " kay-xmas-bauble-swing--jingle" : ""}`}>
        <span className="kay-xmas-bauble-string" />
        <span className="kay-xmas-bauble-cap" />
        <span className="kay-xmas-bauble-ball" />
      </span>
    </button>
  );
}

function GiftBox() {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(0);

  function toggle() {
    if (!open) {
      setNote((n) => (n + 1 + Math.floor(Math.random() * (CHRISTMAS_NOTES.length - 1))) % CHRISTMAS_NOTES.length);
      window.setTimeout(() => burstFromElement(ref.current, 60), 260);
    }
    setOpen((o) => !o);
  }

  return (
    <div className="kay-xmas-giftwrap">
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        className={`kay-xmas-gift${open ? " kay-xmas-gift--open" : ""}`}
        aria-label={open ? "Wrap the gift again" : "Unwrap the gift"}
        aria-pressed={open}
      >
        <span className="kay-xmas-gift-rays" aria-hidden />
        <span className="kay-xmas-gift-card" aria-live="polite">
          <span className="kay-xmas-gift-card-mark">K</span>
          <span className="kay-xmas-gift-card-text">{CHRISTMAS_NOTES[note]}</span>
        </span>
        <span className="kay-xmas-gift-body" aria-hidden />
        <span className="kay-xmas-gift-lid" aria-hidden>
          <span className="kay-xmas-gift-bow">
            <i />
            <i />
            <b />
          </span>
        </span>
        <span className="kay-xmas-gift-shadow" aria-hidden />
      </button>
      <p className="kay-xmas-gift-hint">{open ? "Tap to wrap it back up" : "Tap to unwrap"}</p>
    </div>
  );
}

export function ChristmasHero({ phase, year, cutoff }: Props) {
  const copy = COPY[phase];
  const [cutoffOpen, setCutoffOpen] = useState(false);
  useEffect(() => setCutoffOpen(Boolean(cutoff) && cutoffStillOpen(cutoff)), [cutoff]);

  return (
    <section className="kay-xmas-hero overflow-hidden bg-kay-bg">
      <div className="grid lg:min-h-[calc(100vh-60px)] lg:grid-cols-2 lg:items-stretch">
        <div className="relative z-10 flex min-w-0 flex-col justify-center px-4 pb-12 pt-12 sm:px-12 lg:px-16 lg:py-16 xl:px-24 2xl:pl-[max(6rem,calc((100vw-1440px)/2+4rem))]">
          <div className="max-w-[560px]">
            <p className="kay-xmas-eyebrow">
              <span className="kay-xmas-eyebrow-star" aria-hidden>
                ✦
              </span>
              The Kay Christmas · {year}
            </p>
            <h1 className="mt-5 font-serif text-[40px] leading-[1.05] tracking-[-0.015em] text-kay-fg sm:text-[52px] lg:text-[62px] xl:text-[68px]">
              {copy.top}
              <br />
              <span className="kay-xmas-shine">{copy.shine}</span>
            </h1>
            <p className="mt-5 max-w-[440px] text-[15px] leading-[1.65] text-kay-muted sm:text-[16px]">
              {copy.sub}
            </p>

            <Countdown phase={phase} />

            {cutoffOpen && (
              <p className="kay-xmas-cutoff mt-6">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                  <path
                    d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
                Order by <strong>{formatCutoff(cutoff)}</strong> for delivery before Christmas
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="#under-the-tree"
                className="inline-flex h-[46px] items-center gap-2.5 rounded-full bg-kay-accent px-7 text-[14px] font-medium text-kay-accent-fg shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-all hover:-translate-y-0.5 hover:shadow-md hover:brightness-110"
              >
                Shop Christmas gifts
                <IconArrowRight className="opacity-90" />
              </Link>
              {phase === "advent" || phase === "christmas" ? (
                <Link
                  href="#advent"
                  className="kay-xmas-btn-outline inline-flex h-[46px] items-center gap-2 rounded-full px-7 text-[14px] font-medium transition-all hover:-translate-y-0.5"
                >
                  Open today&rsquo;s door
                </Link>
              ) : null}
              <Link
                href="/table"
                className="inline-flex h-[46px] items-center gap-2 rounded-full border border-kay-gold bg-transparent px-7 text-[14px] font-medium text-kay-gold transition-all hover:-translate-y-0.5 hover:bg-kay-gold-light/40"
              >
                Christmas treats
              </Link>
            </div>
          </div>
        </div>

        <div className="kay-xmas-scene relative min-h-[460px] w-full sm:min-h-[520px] lg:min-h-0">
          <div className="kay-xmas-scene-glow" aria-hidden />
          {STARS.map((s, i) => (
            <span
              key={i}
              className="kay-xmas-star"
              style={{ left: s.l, top: s.t, animationDelay: s.d }}
              aria-hidden
            />
          ))}
          {BAUBLES.map((b, i) => (
            <Bauble key={i} b={b} index={i} />
          ))}
          <GiftBox />
          <div className="kay-xmas-scene-ground" aria-hidden />
        </div>
      </div>
    </section>
  );
}
