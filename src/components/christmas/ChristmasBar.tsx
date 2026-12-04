"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSeason } from "@/components/christmas/SeasonProvider";
import { christmasYear, cutoffStillOpen, formatCutoff } from "@/lib/season";

const DISMISS_KEY = "kay:xmas-bar-dismissed";

function Snowflake({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="14" height="14" aria-hidden>
      <path
        d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.2l3.4.3L6 13.6M20 13.8l-3.4-.3L18 10.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Slim festive strip above the header: days to go and the delivery cut-off. */
export function ChristmasBar() {
  const { active, phase, config } = useSeason();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (!active || dismissed) return null;

  const year = christmasYear();
  const cutoff = config.deliveryCutoff;

  let message: React.ReactNode;
  let href = "/gifts";
  if (phase === "advent") {
    message =
      cutoff && cutoffStillOpen(cutoff) ? (
        <>
          <strong>Christmas delivery</strong>
          <span className="kay-xmas-bar-sep" aria-hidden>
            ·
          </span>
          Order by {formatCutoff(cutoff)} to have it there before the 25th
        </>
      ) : (
        <>
          <strong>Running late?</strong>
          <span className="kay-xmas-bar-sep" aria-hidden>
            ·
          </span>
          Kay&rsquo;s Kitchen bakes to order
        </>
      );
    if (!(cutoff && cutoffStillOpen(cutoff))) href = "/table";
  } else if (phase === "christmas") {
    message = <strong>Merry Christmas from all of us at Kay</strong>;
  } else if (phase === "countdown") {
    message = (
      <>
        <strong>Hello, {year + 1}</strong>
        <span className="kay-xmas-bar-sep" aria-hidden>
          ·
        </span>
        Start the new year with a gift
      </>
    );
  } else {
    message = <strong>Happy New Year from Kay. Here&rsquo;s to a beautiful {year + 1}</strong>;
  }

  function dismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="kay-xmas-bar" role="region" aria-label="Christmas at Kay">
      <Link href={href} className="kay-xmas-bar-link">
        <Snowflake className="kay-xmas-bar-flake" />
        <span className="kay-xmas-bar-text">{message}</span>
        <Snowflake className="kay-xmas-bar-flake kay-xmas-bar-flake--r" />
      </Link>
      <button type="button" onClick={dismiss} className="kay-xmas-bar-close" aria-label="Hide">
        ×
      </button>
    </div>
  );
}
