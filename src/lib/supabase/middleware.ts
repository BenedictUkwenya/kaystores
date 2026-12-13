import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  AFTER_DARK_AGE_COOKIE,
  requiresAfterDarkAgeCookie,
} from "@/lib/after-dark/age-gate";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  CONFIRM_LOGIN_PATH,
  FRESH_EMAIL_PROOF,
  SEEN_COOKIE,
  SEEN_REFRESH,
  SESSION_POLICY,
  STAMP_COOKIE_OPTIONS,
  TRUST_COOKIE,
  nowSeconds,
  readStamp,
  sessionClaims,
  signStamp,
} from "@/lib/auth/session-policy";

/** API routes that work without a verified device (public, auth or machine-to-machine). */
const API_OPEN_WITHOUT_VERIFY = [
  "/api/auth/",
  "/api/webhooks",
  "/api/cron",
  "/api/season",
  "/api/products",
  "/api/maps",
  "/api/shipping",
  "/api/launch",
  "/api/after-dark",
  "/api/reveal",
  "/api/handover",
  "/api/ai",
  "/api/search",
];

function withCookies(target: NextResponse, source: NextResponse) {
  for (const cookie of source.cookies.getAll()) target.cookies.set(cookie);
  return target;
}

function pruneStaleAuthCookies(
  request: NextRequest,
  response: NextResponse,
  cookiesToSet: { name: string }[],
) {
  const keep = new Set(cookiesToSet.map(({ name }) => name));

  for (const { name } of request.cookies.getAll()) {
    if (name.includes("-auth-token") && !keep.has(name)) {
      response.cookies.delete(name);
    }
  }
}

async function fetchUserProfileMeta(
  userId: string,
): Promise<{ role: "customer" | "vendor" | "admin" | null; accountStatus: string | null }> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const { url } = getSupabaseConfig();
  if (!serviceKey || !url) return { role: null, accountStatus: null };

  const admin = createSupabaseClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await admin
    .from("profiles")
    .select("role, account_status")
    .eq("id", userId)
    .maybeSingle();
  return {
    role: (data?.role as "customer" | "vendor" | "admin") ?? null,
    accountStatus: (data?.account_status as string) ?? null,
  };
}

export async function updateSession(request: NextRequest) {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  const pathname = request.nextUrl.pathname;

  if (
    requiresAfterDarkAgeCookie(pathname) &&
    request.cookies.get(AFTER_DARK_AGE_COOKIE)?.value !== "1"
  ) {
    const gate = new URL("/after-dark", request.url);
    if (pathname.startsWith("/after-dark/")) {
      gate.searchParams.set("next", pathname + request.nextUrl.search);
    }
    return NextResponse.redirect(gate);
  }

  if (!isConfigured) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[],
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
        pruneStaleAuthCookies(request, supabaseResponse, cookiesToSet);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdminRoute = pathname.startsWith("/admin");
  const isVendorPortal =
    pathname.startsWith("/vendor") && !pathname.startsWith("/vendor/apply");
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/verify") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");
  const isSuspendedPage = pathname === "/account-suspended";
  const isSupportPage =
    pathname === "/support" ||
    pathname.startsWith("/support/") ||
    pathname.startsWith("/api/support");

  if (user && !isAuthPage) {
    const { role, accountStatus } = await fetchUserProfileMeta(user.id);

    if (accountStatus === "blocked") {
      const login = new URL("/login", request.url);
      login.searchParams.set("error", "account_blocked");
      const response = NextResponse.redirect(login);
      response.cookies.delete("sb-access-token");
      return response;
    }

    if (
      accountStatus === "suspended" &&
      !isSuspendedPage &&
      !isSupportPage
    ) {
      return NextResponse.redirect(new URL("/account-suspended", request.url));
    }

    // --- Session expiry and email verification -------------------------
    const isApi = pathname.startsWith("/api/");
    const isConfirmPage = pathname === CONFIRM_LOGIN_PATH;
    const policy = SESSION_POLICY[role ?? "customer"];
    const now = nowSeconds();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const { authAt, emailProofAt } = sessionClaims(session?.access_token);
    const seen = await readStamp(request.cookies.get(SEEN_COOKIE)?.value);
    const lastSeen = seen?.userId === user.id ? seen.at : null;

    const endReason =
      authAt && now - authAt > policy.maxSession
        ? "expired"
        : lastSeen && now - lastSeen > policy.idle
          ? "idle"
          : null;

    if (endReason) {
      await supabase.auth.signOut({ scope: "local" });
      let ended: NextResponse;
      if (isApi) {
        ended = NextResponse.json(
          { error: "Your session has ended. Please sign in again.", reason: endReason },
          { status: 401 },
        );
      } else {
        const login = new URL("/login", request.url);
        login.searchParams.set("reason", endReason);
        login.searchParams.set("next", pathname + request.nextUrl.search);
        ended = NextResponse.redirect(login);
      }
      withCookies(ended, supabaseResponse);
      ended.cookies.delete(SEEN_COOKIE);
      return ended;
    }

    if (!lastSeen || now - lastSeen > SEEN_REFRESH) {
      supabaseResponse.cookies.set(SEEN_COOKIE, await signStamp(user.id, now), {
        ...STAMP_COOKIE_OPTIONS,
        maxAge: 60 * 24 * 60 * 60,
      });
    }

    const trust = await readStamp(request.cookies.get(TRUST_COOKIE)?.value);
    let trusted = trust?.userId === user.id && now - trust.at < policy.trust;
    if (!trusted && emailProofAt && now - emailProofAt < FRESH_EMAIL_PROOF) {
      // They just signed in with an emailed code (sign-up, reset, or the confirm step).
      supabaseResponse.cookies.set(TRUST_COOKIE, await signStamp(user.id, emailProofAt), {
        ...STAMP_COOKIE_OPTIONS,
        maxAge: policy.trust,
      });
      trusted = true;
    }

    const openApi = isApi && API_OPEN_WITHOUT_VERIFY.some((p) => pathname.startsWith(p));
    if (!trusted && !isConfirmPage && !isSuspendedPage && !openApi) {
      if (isApi) {
        return NextResponse.json(
          { error: "Enter the code we emailed you to continue.", reason: "verify" },
          { status: 401 },
        );
      }
      const confirm = new URL(CONFIRM_LOGIN_PATH, request.url);
      confirm.searchParams.set("next", pathname + request.nextUrl.search);
      return withCookies(NextResponse.redirect(confirm), supabaseResponse);
    }

    if (trusted && isConfirmPage) {
      const next = request.nextUrl.searchParams.get("next");
      const target =
        next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
      return withCookies(NextResponse.redirect(new URL(target, request.url)), supabaseResponse);
    }

    if (isAdminRoute && role !== "admin") {
      return NextResponse.redirect(new URL("/account", request.url));
    }

    if (isVendorPortal && role !== "vendor" && role !== "admin") {
      return NextResponse.redirect(new URL("/vendor/apply", request.url));
    }
  } else if (isAdminRoute || isVendorPortal) {
    if (!user) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
  }

  return supabaseResponse;
}
