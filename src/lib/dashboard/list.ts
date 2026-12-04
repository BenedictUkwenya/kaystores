/** Server-side helpers for dashboard list pages driven by ?q=&sort=&tab=. */

export type ListSearchParams = Promise<Record<string, string | string[] | undefined>>;

export function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** Pick a value from a fixed list, falling back to the first. */
export function oneOf<T extends string>(value: string, allowed: readonly T[], fallback?: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : (fallback ?? allowed[0]);
}

/** True when every word of the query appears somewhere in the fields. */
export function matchesQuery(q: string, ...fields: (string | null | undefined | number)[]): boolean {
  if (!q) return true;
  const hay = fields
    .filter((f) => f !== null && f !== undefined)
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function byText<T>(get: (item: T) => string | null | undefined) {
  return (a: T, b: T) => (get(a) ?? "").localeCompare(get(b) ?? "", undefined, { sensitivity: "base" });
}

export function byNumber<T>(get: (item: T) => number | null | undefined, desc = true) {
  return (a: T, b: T) => {
    const x = get(a) ?? -Infinity;
    const y = get(b) ?? -Infinity;
    return desc ? y - x : x - y;
  };
}

export function byDate<T>(get: (item: T) => string | null | undefined, desc = true) {
  return (a: T, b: T) => {
    const x = get(a) ?? "";
    const y = get(b) ?? "";
    return desc ? y.localeCompare(x) : x.localeCompare(y);
  };
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
