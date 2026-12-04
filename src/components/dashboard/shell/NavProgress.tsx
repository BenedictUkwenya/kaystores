"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const START_EVENT = "kay:nav-start";

/** Call before a programmatic router.push / replace so the top bar shows straight away. */
export function startNavProgress() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(START_EVENT));
}

function isPlainLeftClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * Thin gold bar across the top of the screen while the next page loads.
 * Starts on any internal link click (or startNavProgress) and finishes when the URL changes.
 */
export function NavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timers = useRef<number[]>([]);
  const active = useRef(false);

  function clearTimers() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }

  useEffect(() => {
    function start() {
      clearTimers();
      active.current = true;
      setState("loading");
      setWidth(8);
      // Trickle towards 90% so it always looks like it's moving.
      const steps = [30, 50, 65, 75, 82, 87, 90];
      steps.forEach((w, i) => {
        timers.current.push(window.setTimeout(() => setWidth(w), 150 + i * 450));
      });
      // Never hang around forever (e.g. a link that went nowhere).
      timers.current.push(window.setTimeout(() => finish(), 12000));
    }

    function finish() {
      if (!active.current) return;
      active.current = false;
      clearTimers();
      setWidth(100);
      setState("done");
      timers.current.push(
        window.setTimeout(() => {
          setState("idle");
          setWidth(0);
        }, 350),
      );
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || !isPlainLeftClick(event)) return;
      const anchor = (event.target as HTMLElement | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    window.addEventListener("kay:nav-done", finish);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
      window.removeEventListener("kay:nav-done", finish);
      clearTimers();
    };
  }, []);

  // URL changed: the new page is in.
  useEffect(() => {
    window.dispatchEvent(new Event("kay:nav-done"));
  }, [pathname, searchParams]);

  if (state === "idle") return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]" aria-hidden>
      <div
        className="h-full bg-kay-gold shadow-[0_0_10px_rgba(184,154,106,0.8)] transition-[width,opacity] duration-300 ease-out"
        style={{ width: `${width}%`, opacity: state === "done" ? 0 : 1 }}
      />
    </div>
  );
}
