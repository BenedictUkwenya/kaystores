"use client";

import { useSeason } from "@/components/christmas/SeasonProvider";

const BULBS = 56;

/** A string of fairy lights hanging under the shop header. */
export function ChristmasLights() {
  const { active } = useSeason();
  if (!active) return null;
  return (
    <div className="kay-xmas-lights" aria-hidden>
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className="kay-xmas-bulb" style={{ "--i": i } as React.CSSProperties} />
      ))}
    </div>
  );
}
