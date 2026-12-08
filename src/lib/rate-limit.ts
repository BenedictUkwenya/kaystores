import { createAdminClient } from "@/lib/supabase/admin";

export type RateLimitResult = { ok: boolean; retryAfter: number };

/** Used when migration 049 hasn't been run yet (per server instance only). */
const memory = new Map<string, { count: number; resetAt: number }>();

function hitMemory(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  return { ok: entry.count <= limit, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
}

/**
 * Count one hit against `key` and say whether it is still within
 * `limit` hits per `windowSeconds`. Backed by Postgres so every Vercel
 * instance shares the count; falls back to memory if that isn't available.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const admin = createAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin.rpc("hit_rate_limit", {
        p_key: key,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row) {
        const resetAt = new Date(row.reset_at as string).getTime();
        return {
          ok: Boolean(row.allowed),
          retryAfter: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
        };
      }
    } catch {
      // fall through to memory
    }
  }
  return hitMemory(key, limit, windowSeconds);
}

/** Check several limits; the first one that is exceeded wins. */
export async function rateLimitAll(
  checks: [key: string, limit: number, windowSeconds: number][],
): Promise<RateLimitResult> {
  const results = await Promise.all(checks.map(([k, l, w]) => rateLimit(k, l, w)));
  const blocked = results.filter((r) => !r.ok);
  if (!blocked.length) return { ok: true, retryAfter: 0 };
  return { ok: false, retryAfter: Math.max(...blocked.map((r) => r.retryAfter)) };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function waitText(seconds: number) {
  if (seconds < 90) return "a minute";
  return `${Math.ceil(seconds / 60)} minutes`;
}

export function tooManyRequests(retryAfter: number, what = "attempts") {
  return Response.json(
    { error: `Too many ${what}. Please wait ${waitText(retryAfter)} and try again.`, retryAfter },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
