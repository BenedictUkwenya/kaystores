"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  DEFAULT_SEASON,
  isSeasonHiddenRoute,
  isSeasonOn,
  sanitizeSeason,
  seasonPhase,
  type SeasonConfig,
  type SeasonPhase,
} from "@/lib/season";
import "./christmas.css";

const CACHE_KEY = "kay:season-v1";
const SNOW_OFF_KEY = "kay:snow-off";

type SeasonState = {
  /** Christmas is on for this page (mounted, in season, on a shop route). */
  active: boolean;
  phase: SeasonPhase;
  config: SeasonConfig;
  /** The shopper's own snow switch (remembered on this device). */
  snowOn: boolean;
  setSnowOn: (on: boolean) => void;
};

const SeasonContext = createContext<SeasonState>({
  active: false,
  phase: "advent",
  config: DEFAULT_SEASON,
  snowOn: true,
  setSnowOn: () => {},
});

export function useSeason(): SeasonState {
  return useContext(SeasonContext);
}

/** Small "sparkle burst" at a screen point, drawn by the snow canvas. */
export function seasonBurst(x: number, y: number, count = 36) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("kay:season-burst", { detail: { x, y, count } }));
}

export function burstFromElement(el: Element | null, count?: number) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  seasonBurst(r.left + r.width / 2, r.top + r.height / 3, count);
}

export function SeasonProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [config, setConfig] = useState<SeasonConfig>(DEFAULT_SEASON);
  const [now, setNow] = useState(() => Date.now());
  const [snowOn, setSnowOnState] = useState(true);

  useEffect(() => {
    // Last known admin switch first, so a forced "off" never flashes festive.
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) setConfig(sanitizeSeason(JSON.parse(cached)));
      setSnowOnState(localStorage.getItem(SNOW_OFF_KEY) !== "1");
    } catch {
      /* storage unavailable */
    }
    setMounted(true);

    let cancelled = false;
    fetch("/api/season")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { config?: Partial<SeasonConfig> } | null) => {
        if (cancelled || !data?.config) return;
        const next = sanitizeSeason(data.config);
        setConfig(next);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {});

    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const active = mounted && isSeasonOn(config, now) && !isSeasonHiddenRoute(pathname);
  const phase = seasonPhase(now);

  useEffect(() => {
    const root = document.documentElement;
    if (active) root.setAttribute("data-season", "christmas");
    else root.removeAttribute("data-season");
  }, [active]);

  const setSnowOn = useCallback((on: boolean) => {
    setSnowOnState(on);
    try {
      if (on) localStorage.removeItem(SNOW_OFF_KEY);
      else localStorage.setItem(SNOW_OFF_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ active, phase, config, snowOn, setSnowOn }),
    [active, phase, config, snowOn, setSnowOn],
  );

  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>;
}
