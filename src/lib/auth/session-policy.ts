/**
 * How long people stay signed in, and how often they must prove their
 * email again. Runs in middleware, so only Web APIs here (no Node imports).
 *
 *   maxSession  sign in again this long after the last sign-in, however active
 *   idle        sign in again after this long without opening Kay
 *   trust       a device stays "verified" this long after an email code;
 *               signing in on an unverified device asks for a code
 */
export type SessionRole = "customer" | "vendor" | "admin";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

export const SESSION_POLICY: Record<SessionRole, { maxSession: number; idle: number; trust: number }> = {
  customer: { maxSession: 30 * DAY, idle: 14 * DAY, trust: 30 * DAY },
  vendor: { maxSession: 14 * DAY, idle: 3 * DAY, trust: 14 * DAY },
  admin: { maxSession: 7 * DAY, idle: 12 * HOUR, trust: 7 * DAY },
};

/** Signed, httpOnly: "this device proved this user's email at <time>". */
export const TRUST_COOKIE = "kay_trust";
/** Signed, httpOnly: "this user last opened Kay at <time>". */
export const SEEN_COOKIE = "kay_seen";
/** Re-write the seen cookie at most this often. */
export const SEEN_REFRESH = 5 * 60;
/** A sign-in by email code this recent counts as verifying the device. */
export const FRESH_EMAIL_PROOF = 15 * 60;

export const CONFIRM_LOGIN_PATH = "/confirm-login";

export function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function secret(): string {
  return process.env.SESSION_SECRET?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
}

function b64url(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

/** `${userId}.${unixSeconds}.${signature}` */
export async function signStamp(userId: string, at = nowSeconds()): Promise<string> {
  const body = `${userId}.${at}`;
  return `${body}.${await hmac(body)}`;
}

export async function readStamp(value: string | undefined): Promise<{ userId: string; at: number } | null> {
  if (!value || !secret()) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [userId, at, sig] = parts;
  const expected = await hmac(`${userId}.${at}`);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i += 1) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  const n = Number(at);
  return Number.isFinite(n) ? { userId, at: n } : null;
}

type AmrEntry = { method?: string; timestamp?: number };

/** Read the (already server-verified) Supabase access token's claims. */
export function sessionClaims(accessToken: string | undefined): { authAt: number | null; emailProofAt: number | null } {
  if (!accessToken) return { authAt: null, emailProofAt: null };
  try {
    const payload = accessToken.split(".")[1];
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as {
      amr?: AmrEntry[];
      iat?: number;
    };
    const amr = Array.isArray(json.amr) ? json.amr : [];
    const stamps = amr.map((a) => Number(a.timestamp)).filter(Number.isFinite);
    // Anything but a password (or a silent refresh) means they used an emailed code or link.
    const proofs = amr
      .filter((a) => a.method && !["password", "token_refresh", "anonymous"].includes(a.method))
      .map((a) => Number(a.timestamp))
      .filter(Number.isFinite);
    return {
      authAt: stamps.length ? Math.max(...stamps) : (json.iat ?? null),
      emailProofAt: proofs.length ? Math.max(...proofs) : null,
    };
  } catch {
    return { authAt: null, emailProofAt: null };
  }
}

export const STAMP_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
