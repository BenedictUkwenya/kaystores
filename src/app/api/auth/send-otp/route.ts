import { clientIp, rateLimitAll, tooManyRequests } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { sendResendAuthOtp } from "@/lib/auth/resend-otp";
import type { AuthOtpAction } from "@/lib/email/types";

export async function POST(request: Request) {
  const limited = await rateLimitAll([[`otp:ip:${clientIp(request)}`, 10, 900]]);
  if (!limited.ok) return tooManyRequests(limited.retryAfter, "code requests");
  try {
    const body = (await request.json()) as {
      email?: string;
      action?: string;
    };

    const emailKey = (body.email ?? "").trim().toLowerCase();
    if (emailKey) {
      const perEmail = await rateLimitAll([[`otp:email:${emailKey}`, 4, 900]]);
      if (!perEmail.ok) return tooManyRequests(perEmail.retryAfter, "code requests");
    }

    const action =
      body.action === "recovery" ? "recovery" : ("signup" as AuthOtpAction);

    const result = await sendResendAuthOtp({
      email: body.email ?? "",
      action,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status ?? 400 },
      );
    }

    return NextResponse.json({ ok: true, verifyType: result.verifyType });
  } catch {
    return NextResponse.json(
      { error: "Could not send verification email." },
      { status: 500 },
    );
  }
}
