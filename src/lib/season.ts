/**
 * Kay Christmas — a temporary seasonal takeover of the shop.
 * Safe on client and server (no server imports). All dates are Lagos time (UTC+1, no DST).
 *
 * Window (mode "auto"): 1 December → 6 January.
 *   advent     1–24 Dec   count down to Christmas Day
 *   christmas  25–26 Dec  Merry Christmas
 *   countdown  27–31 Dec  count down to New Year
 *   newyear    1–6 Jan    Happy New Year
 * Admins can force it on or off at /admin/storefront.
 */

export type SeasonMode = "auto" | "on" | "off";

export type SeasonConfig = {
  mode: SeasonMode;
  /** Falling snow across the shop. */
  snow: boolean;
  /** The once-per-session "unwrap" intro after the Kay splash. */
  intro: boolean;
  /** Last day to order for delivery before Christmas (YYYY-MM-DD). Empty means 20 Dec. */
  deliveryCutoff: string;
};

export type SeasonPhase = "advent" | "christmas" | "countdown" | "newyear";

export const SEASON_KEY = "season";

export const DEFAULT_SEASON: SeasonConfig = {
  mode: "auto",
  snow: true,
  intro: true,
  deliveryCutoff: "",
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** Year, month (1-12) and day as a Lagos wall clock reads them. */
export function lagosParts(now = Date.now()) {
  const d = new Date(now + LAGOS_OFFSET_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** The Christmas this season belongs to (January still belongs to last year's). */
export function christmasYear(now = Date.now()): number {
  const { year, month } = lagosParts(now);
  return month === 1 ? year - 1 : year;
}

/** Midnight Lagos on the given calendar date, as epoch ms. */
export function lagosMidnight(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) - LAGOS_OFFSET_MS;
}

export function isInChristmasWindow(now = Date.now()): boolean {
  const { month, day } = lagosParts(now);
  return month === 12 || (month === 1 && day <= 6);
}

export function isSeasonOn(config: Pick<SeasonConfig, "mode">, now = Date.now()): boolean {
  if (config.mode === "on") return true;
  if (config.mode === "off") return false;
  return isInChristmasWindow(now);
}

export function seasonPhase(now = Date.now()): SeasonPhase {
  const { month, day } = lagosParts(now);
  if (month === 1) return "newyear";
  if (month === 12 && day >= 27) return "countdown";
  if (month === 12 && day >= 25) return "christmas";
  return "advent";
}

/** What the big countdown is counting to, or null when there is nothing to count. */
export function countdownTarget(now = Date.now()): { at: number; label: string } | null {
  const phase = seasonPhase(now);
  const year = christmasYear(now);
  if (phase === "advent") {
    return { at: lagosMidnight(year, 12, 25), label: "until Christmas" };
  }
  if (phase === "countdown") {
    return { at: lagosMidnight(year + 1, 1, 1), label: `until ${year + 1}` };
  }
  return null;
}

export function countdownParts(target: number, now = Date.now()) {
  const totalMs = Math.max(0, target - now);
  const s = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    totalMs,
  };
}

/** Advent day that is open today: 0 before December, 1–24 in advent, 24 after. */
export function adventDayToday(now = Date.now()): number {
  const { month, day } = lagosParts(now);
  if (month === 1) return 24;
  if (month !== 12) return 0;
  return Math.min(24, day);
}

export function defaultCutoff(now = Date.now()): string {
  return `${christmasYear(now)}-12-20`;
}

/** "Sat 20 Dec" style label for a YYYY-MM-DD date. */
export function formatCutoff(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** True while the cutoff date (inclusive, Lagos) has not passed and we're before Christmas. */
export function cutoffStillOpen(date: string, now = Date.now()): boolean {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return false;
  return now < lagosMidnight(y, m, d + 1) && seasonPhase(now) === "advent";
}

export function sanitizeSeason(input: Partial<SeasonConfig>): SeasonConfig {
  const mode: SeasonMode =
    input.mode === "on" || input.mode === "off" ? input.mode : "auto";
  const cutoff = String(input.deliveryCutoff ?? "").trim();
  return {
    mode,
    snow: input.snow !== false,
    intro: input.intro !== false,
    deliveryCutoff: /^\d{4}-\d{2}-\d{2}$/.test(cutoff) ? cutoff : "",
  };
}

/** Routes that stay calm: work tools, checkout, auth, and the After Dark world. */
export const SEASON_HIDDEN_PREFIXES = [
  "/admin",
  "/vendor",
  "/checkout",
  "/after-dark",
  "/login",
  "/signup",
  "/verify",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/handover",
  "/reveal",
  "/split",
  "/account-suspended",
];

export function isSeasonHiddenRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return SEASON_HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Little notes inside the gift box on the home hero. */
export const CHRISTMAS_NOTES: readonly string[] = [
  "The best gifts say “I was listening.”",
  "Wrapped with care, delivered with love.",
  "Somebody out there deserves a little extra this year.",
  "It's not the price tag. It's the thought, beautifully wrapped.",
  "Make someone's December unforgettable.",
  "Joy, delivered to the door.",
  "This year, give the gift they'll still talk about in July.",
];

/** One line per advent door. */
export const ADVENT_TEASERS: readonly string[] = [
  "For the one who has everything",
  "Small box, big smile",
  "Office Secret Santa, sorted",
  "For your favourite person",
  "Treat yourself, it's December",
  "For the host with the most",
  "Something sparkly",
  "For the early riser",
  "For Mum, obviously",
  "For the one who's always cold",
  "A little bit of luxury",
  "For the friend who listens",
  "Stocking-sized joy",
  "For Dad, finally",
  "For the foodie",
  "Make it a moment",
  "For the person you never know what to get",
  "Unwrap slowly",
  "For the little ones",
  "For your plus-one",
  "Last-minute hero",
  "For the one far away",
  "Christmas Eve magic",
  "The big one",
];
