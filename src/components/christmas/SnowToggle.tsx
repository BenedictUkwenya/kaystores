"use client";

import { useSeason } from "@/components/christmas/SeasonProvider";

/** Little round switch, bottom-left, so nobody is stuck with snow they don't want. */
export function SnowToggle() {
  const { active, config, snowOn, setSnowOn } = useSeason();
  if (!active || !config.snow) return null;
  const label = snowOn ? "Stop the snow" : "Let it snow";
  return (
    <button
      type="button"
      className={`kay-xmas-snow-toggle${snowOn ? "" : " kay-xmas-snow-toggle--off"}`}
      onClick={() => setSnowOn(!snowOn)}
      aria-pressed={snowOn}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        <path
          d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
