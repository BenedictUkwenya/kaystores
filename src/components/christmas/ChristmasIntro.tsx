"use client";

import { useEffect, useState } from "react";
import { useBrandUI } from "@/providers/BrandUIProvider";
import { useSeason } from "@/components/christmas/SeasonProvider";
import { christmasYear } from "@/lib/season";

const SEEN_KEY = "kay:xmas-intro-seen-v1";
const RUN_MS = 3900;

/**
 * Once per visit, right after the Kay splash: the screen is a wrapped present.
 * The bow lifts, the ribbon slides away, the paper parts, and the greeting shows.
 */
export function ChristmasIntro() {
  const { active, config, phase } = useSeason();
  const { splashDone } = useBrandUI();
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!active || !config.intro || !splashDone) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      return;
    }
    // Mark it seen only once it actually starts, so a cancelled run doesn't use it up.
    const raf = requestAnimationFrame(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* ignore */
      }
      setShow(true);
    });
    const fade = window.setTimeout(() => setLeaving(true), RUN_MS - 500);
    const done = window.setTimeout(() => setShow(false), RUN_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, [active, config.intro, splashDone]);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  function skip() {
    setLeaving(true);
    window.setTimeout(() => setShow(false), 350);
  }

  if (!show) return null;

  const newYear = phase === "countdown" || phase === "newyear";
  const year = christmasYear() + 1;

  return (
    <div
      className={`kay-xmas-intro${leaving ? " kay-xmas-intro--leaving" : ""}`}
      role="presentation"
      onClick={skip}
    >
      <div className="kay-xmas-intro-greeting" aria-live="polite">
        <span className="kay-xmas-intro-small">
          {newYear ? `Welcome to ${year}` : "From all of us at Kay"}
        </span>
        <span className="kay-xmas-intro-big">{newYear ? "Happy New Year" : "Merry Christmas"}</span>
      </div>
      <div className="kay-xmas-intro-paper kay-xmas-intro-paper--left" aria-hidden />
      <div className="kay-xmas-intro-paper kay-xmas-intro-paper--right" aria-hidden />
      <div className="kay-xmas-intro-ribbon kay-xmas-intro-ribbon--v" aria-hidden />
      <div className="kay-xmas-intro-ribbon kay-xmas-intro-ribbon--h" aria-hidden />
      <div className="kay-xmas-intro-bow" aria-hidden>
        <i />
        <i />
        <b />
      </div>
      <span className="kay-xmas-intro-skip">Tap to skip</span>
    </div>
  );
}
