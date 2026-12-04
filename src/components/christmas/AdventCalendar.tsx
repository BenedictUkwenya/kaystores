"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/types/product";
import { formatNaira } from "@/lib/data/home";
import { seededShuffle } from "@/lib/products/shuffle";
import { ADVENT_TEASERS, adventDayToday } from "@/lib/season";
import { burstFromElement } from "@/components/christmas/SeasonProvider";

type Props = {
  products: Product[];
  year: number;
  /** Server's view of today's door, so the first paint matches. */
  initialToday: number;
};

const PAPERS = ["evergreen", "berry", "gold", "midnight"] as const;

function DoorIcon({ day }: { day: number }) {
  const kind = day === 24 ? 0 : day % 5;
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className="kay-advent-icon">
      {kind === 0 && <path {...common} d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />}
      {kind === 1 && <path {...common} d="M12 3l5 7h-3l4 5h-4l3 4H7l3-4H6l4-5H7zM12 19v2" />}
      {kind === 2 && <path {...common} d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" />}
      {kind === 3 && <path {...common} d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />}
      {kind === 4 && <path {...common} d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3-2-5 1" />}
    </svg>
  );
}

function storageKey(year: number) {
  return `kay:advent-${year}`;
}

export function AdventCalendar({ products, year, initialToday }: Props) {
  const [today, setToday] = useState(initialToday);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const [nudged, setNudged] = useState<number | null>(null);

  const order = useMemo(
    () => seededShuffle(Array.from({ length: 24 }, (_, i) => i + 1), `kay-advent-${year}`),
    [year],
  );

  useEffect(() => {
    setToday(adventDayToday());
    try {
      const raw = localStorage.getItem(storageKey(year));
      if (raw) setOpened(new Set((JSON.parse(raw) as number[]).filter(Number.isInteger)));
    } catch {
      /* ignore */
    }
  }, [year]);

  function open(day: number, el: HTMLElement) {
    if (day > today) {
      setNudged(day);
      window.setTimeout(() => setNudged((d) => (d === day ? null : d)), 1800);
      return;
    }
    if (opened.has(day)) return;
    const next = new Set(opened).add(day);
    setOpened(next);
    burstFromElement(el, day === 24 ? 80 : 32);
    try {
      localStorage.setItem(storageKey(year), JSON.stringify([...next]));
    } catch {
      /* ignore */
    }
  }

  const productFor = (day: number) =>
    products.length ? products[(day - 1) % products.length] : undefined;

  return (
    <section id="advent" className="kay-advent scroll-mt-24 px-4 py-16 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kay-xmas-eyebrow">
              <span className="kay-xmas-eyebrow-star" aria-hidden>
                ✦
              </span>
              Advent calendar
            </p>
            <h2 className="mt-3 font-serif text-[32px] leading-tight text-kay-fg sm:text-[40px]">
              24 Days of Kay
            </h2>
            <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-kay-muted">
              A new door opens every morning until Christmas Eve, each with a gift idea behind it.
              Missed a day? Earlier doors stay open.
            </p>
          </div>
          <p className="text-[13px] text-kay-muted">
            {today === 0
              ? "The first door opens on 1 December."
              : today >= 24
                ? "Every door is open. Merry Christmas!"
                : `${opened.size} of ${today} doors opened`}
          </p>
        </div>

        <ol className="kay-advent-grid mt-10">
          {order.map((day) => {
            const isOpen = opened.has(day);
            const locked = day > today;
            const isToday = day === today && !isOpen && today < 24;
            const product = productFor(day);
            const paper = PAPERS[day % PAPERS.length];
            return (
              <li
                key={day}
                className={`kay-advent-cell${day === 24 ? " kay-advent-cell--big" : ""}`}
              >
                <div className={`kay-advent-door-frame${isOpen ? " is-open" : ""}`}>
                  <div className="kay-advent-inside">
                    {product ? (
                      <Link href={`/products/${product.slug}`} className="kay-advent-prize" tabIndex={isOpen ? 0 : -1}>
                        <span className="kay-advent-prize-img">
                          {product.images[0] && isOpen ? (
                            <Image src={product.images[0]} alt="" fill sizes="180px" />
                          ) : null}
                        </span>
                        <span className="kay-advent-prize-name">{product.name}</span>
                        <span className="kay-advent-prize-price">{formatNaira(product.price)}</span>
                      </Link>
                    ) : (
                      <Link href="/gifts" className="kay-advent-prize kay-advent-prize--empty" tabIndex={isOpen ? 0 : -1}>
                        <span className="kay-advent-prize-name">Browse all gifts</span>
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => open(day, e.currentTarget)}
                    className={`kay-advent-door kay-advent-door--${paper}${isToday ? " is-today" : ""}${locked ? " is-locked" : ""}${nudged === day ? " is-nudged" : ""}`}
                    aria-label={
                      locked
                        ? `Door ${day}, opens on ${day} December`
                        : isOpen
                          ? `Door ${day}, open`
                          : `Open door ${day}`
                    }
                    aria-disabled={locked || isOpen}
                    tabIndex={isOpen ? -1 : 0}
                  >
                    <span className="kay-advent-door-num">{day}</span>
                    <DoorIcon day={day} />
                    <span className="kay-advent-door-teaser">{ADVENT_TEASERS[day - 1]}</span>
                    {isToday && <span className="kay-advent-door-tag">Open me</span>}
                    {nudged === day && (
                      <span className="kay-advent-door-tip" role="status">
                        Opens {day} Dec
                      </span>
                    )}
                    <span className="kay-advent-door-knob" aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
