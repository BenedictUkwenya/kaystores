"use client";

import { useSeason } from "@/components/christmas/SeasonProvider";
import { christmasYear } from "@/lib/season";

/** Snow drift along the top of the footer, with a short season's greeting. */
export function ChristmasFooterNote() {
  const { active, phase } = useSeason();
  if (!active) return null;
  const year = christmasYear() + 1;
  const line =
    phase === "countdown" || phase === "newyear"
      ? `Thank you for gifting with us this year. Here's to ${year}.`
      : "Merry Christmas and a bright New Year, from all of us at Kay.";
  return (
    <div className="kay-xmas-footer" aria-label="Season's greetings">
      <div className="kay-xmas-footer-drift" aria-hidden />
      <p className="kay-xmas-footer-line">
        <span aria-hidden>✦</span> {line} <span aria-hidden>✦</span>
      </p>
    </div>
  );
}
