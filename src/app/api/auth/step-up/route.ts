import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendKayEmail } from "@/lib/email/send";
import { rateLimit, rateLimitAll, tooManyRequests } from "@/lib/rate-limit";
import {
  SESSION_POLICY,
  STAMP_COOKIE_OPTIONS,
  TRUST_COOKIE,
  signStamp,
  type SessionRole,
} from "@/lib/auth/session-policy";

export const runtime = "nodejs";

/**
 * The "confirm it's you" step after signing in on a new device:
 *   { action: "send" }               email a sign-in code
 *   { action: "verify", code: "…" }  check it and mark this device as verified
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return Response.json({ error: "Please sign in again." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string; code?: string };

  if (body.action === "send") {
    // One email a minute; the page also calls this on load, so repeats are quietly ignored.
    const cooldown = await rateLimit(`stepup:cooldown:${user.id}`, 1, 60);
    if (!cooldown.ok) return Response.json({ ok: true, alreadySent: true });
    const limited = await rateLimitAll([[`stepup:send:${user.id}`, 5, 3600]]);
    if (!limited.ok) return tooManyRequests(limited.retryAfter, "code requests");

    const admin = createAdminClient();
    if (!admin) return Response.json({ error: "Auth is not configured." }, { status: 503 });
    const link = await admin.auth.admin.generateLink({ type: "magiclink", email: user.email });
    const token = link.data?.properties?.email_otp;
    if (link.error || !token) {
      return Response.json({ error: "Could not create a code. Try again shortly." }, { status: 502 });
    }
    const sent = await sendKayEmail({ type: "auth_otp", to: user.email, token, action: "magiclink" });
    if (!sent.ok) return Response.json({ error: sent.error || "Could not send the email." }, { status: 502 });
    return Response.json({ ok: true });
  }

  if (body.action === "verify") {
    const limited = await rateLimitAll([[`stepup:verify:${user.id}`, 8, 900]]);
    if (!limited.ok) return tooManyRequests(limited.retryAfter, "wrong codes");

    const code = String(body.code ?? "").replace(/\s+/g, "");
    if (!/^\d{6,10}$/.test(code)) {
      return Response.json({ error: "Enter the code from the email." }, { status: 400 });
    }
    const { error } = await supabase.auth.verifyOtp({ email: user.email, token: code, type: "email" });
    if (error) {
      return Response.json({ error: "That code is wrong or has expired." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile } = admin
      ? await admin.from("profiles").select("role").eq("id", user.id).maybeSingle()
      : { data: null };
    const role = ((profile?.role as SessionRole | undefined) ?? "customer") as SessionRole;
    const store = await cookies();
    store.set(TRUST_COOKIE, await signStamp(user.id), {
      ...STAMP_COOKIE_OPTIONS,
      maxAge: SESSION_POLICY[role]?.trust ?? SESSION_POLICY.customer.trust,
    });
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
