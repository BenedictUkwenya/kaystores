"use client";

import { useEffect, useState } from "react";

/**
 * The rotating After Dark adverts on the storefront. `strip` is the short line
 * for the bar under the header; `title` and `body` fill the homepage banner.
 * Add, remove or reorder freely: both sliders follow this list.
 */
export const AFTER_DARK_ADS = [
  {
    strip: "Spicier gifts for your partner",
    title: ["Want ", "spicier", " gifts for your partner?"],
    body: "You get it. Perfumes, silks and sensual gifts, made for two.",
  },
  {
    strip: "Turn up the heat tonight",
    title: ["Turn up the ", "heat", " tonight."],
    body: "Gifts for the moments that stay between the two of you.",
  },
  {
    strip: "Date night, sorted",
    title: ["Date night, ", "sorted", "."],
    body: "Candles, scents and something special for later.",
  },
  {
    strip: "Silk, lace & a little mischief",
    title: ["Silk, lace and a little ", "mischief", "."],
    body: "The intimate edit, for grown-ups only.",
  },
  {
    strip: "Plain packaging. No one will know",
    title: ["Your secret is ", "safe", " with us."],
    body: "Plain, unbranded packaging and a private sender name, every time.",
  },
] as const;

/** Index that advances every `ms`; holds still while paused or for reduced-motion visitors. */
export function useRotatingIndex(count: number, ms: number, paused = false) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), ms);
    return () => window.clearInterval(id);
  }, [count, ms, paused]);
  return [index, setIndex] as const;
}
