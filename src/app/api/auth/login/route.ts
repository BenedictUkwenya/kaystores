import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimitAll, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Password sign-in, rate limited per IP and per email to slow down guessing. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) {
    return Response.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const limited = await rateLimitAll([
    [`login:ip:${clientIp(request)}`, 20, 900],
    [`login:email:${email}`, 8, 900],
  ]);
  if (!limited.ok) return tooManyRequests(limited.retryAfter, "sign-in attempts");

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return Response.json({ error: "Auth is not configured on this deployment." }, { status: 503 });
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message = /invalid login credentials/i.test(error.message)
      ? "That email and password don't match."
      : error.message;
    return Response.json({ error: message }, { status: 400 });
  }
  return Response.json({ ok: true });
}
