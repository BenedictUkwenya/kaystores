import { NextResponse } from "next/server";
import {
  extractPaystackWebhookTx,
  verifyPaystackWebhookSignature,
} from "@/lib/payments/paystack";
import { confirmPaymentFromTxRef } from "@/lib/payments/confirm";
import { isPaystackConfigured } from "@/lib/payments/config";
import { sendNotice } from "@/lib/email/notice";
import { captureServer, captureServerException } from "@/lib/analytics/server";

export async function POST(request: Request) {
  if (!isPaystackConfigured()) {
    return NextResponse.json({ error: "Paystack not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: Parameters<typeof extractPaystackWebhookTx>[0];
  try {
    payload = JSON.parse(rawBody) as Parameters<typeof extractPaystackWebhookTx>[0];
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const tx = extractPaystackWebhookTx(payload);
  if (!tx?.successful) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const confirmed = await confirmPaymentFromTxRef(
      tx.txRef,
      tx.reference,
      tx.amountNaira,
      tx.currency,
    );
    if (!confirmed) {
      await sendNotice({
        type: "admin_alert",
        toTeam: true,
        subject: "Paystack payment needs review",
        title: "Payment couldn't be matched",
        paragraphs: [
          `Paystack reported a successful payment (reference ${tx.txRef}, ₦${tx.amountNaira ?? "?"}) that didn't match an open order, share or concierge request at the expected amount.`,
          "Check it in the Paystack dashboard and refund or apply it manually.",
        ],
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[webhooks/paystack]", err);
    await captureServerException(err, undefined, { route: "POST /api/webhooks/paystack", tx_ref: tx.txRef });
    await captureServer("server", "payment_failed", {
      gateway: "paystack",
      reason: "webhook_processing_failed",
    });
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
}
