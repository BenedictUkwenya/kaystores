import { clientIp, rateLimitAll, tooManyRequests } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { sendKayEmail } from "@/lib/email/send";
import { getSiteUrl } from "@/lib/site";
import { runAfterResponse } from "@/lib/after-response";

export async function POST(request: Request) {
  const limited = await rateLimitAll([[`contact:ip:${clientIp(request)}`, 5, 600]]);
  if (!limited.ok) return tooManyRequests(limited.retryAfter, "messages");
  try {
    const body = (await request.json()) as Record<string, string>;
    const email = body.email?.trim();
    const message = body.message?.trim();

    if (!email || !message) {
      return NextResponse.json(
        { error: "Email and message are required." },
        { status: 400 },
      );
    }

    runAfterResponse(() => sendKayEmail({
      type: "contact",
      appUrl: getSiteUrl(),
      contact: {
        firstName: body.firstName,
        lastName: body.lastName,
        email,
        subject: body.subject,
        message,
      },
    }));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not send message." },
      { status: 500 },
    );
  }
}
