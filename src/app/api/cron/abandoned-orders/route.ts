import { createAdminClient } from "@/lib/supabase/admin";
import { adminCancel } from "@/lib/orders/admin-actions";
import { orderAccessPath } from "@/lib/orders/access";
import { sendNotice } from "@/lib/email/notice";
import { formatNaira } from "@/lib/data/home";
import { getEmailSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Unpaid orders older than this are cancelled so their reserved stock goes back on sale. */
const ABANDON_AFTER_HOURS = 48;
/** Unpaid orders at least this old get one "finish paying" email before that. */
const REMIND_AFTER_HOURS = 1;

type Supabase = NonNullable<ReturnType<typeof createAdminClient>>;

/**
 * The job runs once a day, so the window from REMIND_AFTER_HOURS to
 * ABANDON_AFTER_HOURS always contains one run. The reminder is logged in
 * chat_notification_log so each order gets it once.
 */
async function remindUnpaid(db: Supabase) {
  const now = Date.now();
  const { data: orders, error } = await db
    .from("orders")
    .select("id, order_number, buyer, pricing")
    .in("payment_status", ["unpaid", "pending"])
    .neq("status", "cancelled")
    .or("payment_mode.is.null,payment_mode.eq.single")
    .or("payment_reference.is.null,payment_reference.neq.manual-claim")
    .lt("created_at", new Date(now - REMIND_AFTER_HOURS * 3600_000).toISOString())
    .gte("created_at", new Date(now - ABANDON_AFTER_HOURS * 3600_000).toISOString())
    .limit(100);
  if (error) return { reminded: 0, errors: [`remind: ${error.message}`] };

  let reminded = 0;
  const errors: string[] = [];
  for (const order of orders ?? []) {
    const id = String(order.id);
    const buyer = (order.buyer ?? {}) as { fullName?: string; email?: string };
    const email = buyer.email?.trim().toLowerCase();
    if (!email) continue;
    const threadKey = `payment-reminder:${id}`;
    const { data: sent } = await db
      .from("chat_notification_log")
      .select("notified_at")
      .eq("thread_key", threadKey)
      .eq("recipient", email)
      .maybeSingle();
    if (sent) continue;

    const total = Number((order.pricing as { grandTotal?: number } | null)?.grandTotal ?? 0);
    const firstName = buyer.fullName?.trim().split(/\s+/)[0];
    const result = await sendNotice({
      type: "order_update",
      to: [email],
      subject: `Your Kay order ${order.order_number} is waiting for payment`,
      title: "Your order is saved",
      paragraphs: [
        `${firstName ? `Hi ${firstName}, your` : "Your"} order ${order.order_number}${
          total > 0 ? ` for ${formatNaira(total)}` : ""
        } is reserved, but we haven't received payment yet.`,
        "If your payment was declined, try again with another card or a bank transfer. Larger payments are sometimes held by the payment provider's security checks. If it keeps failing, message us on your order page and we'll help you pay another way.",
        "We'll hold your items for a little longer, then release them if the order isn't paid.",
      ],
      ctaUrl: `${getEmailSiteUrl()}${orderAccessPath(id)}`,
      ctaLabel: total > 0 ? `Pay ${formatNaira(total)}` : "Finish paying",
    });
    if (!result.ok) {
      errors.push(`remind ${id}: ${"error" in result ? String(result.error) : "not sent"}`);
      continue;
    }
    reminded += 1;
    await db
      .from("chat_notification_log")
      .upsert(
        { thread_key: threadKey, recipient: email, notified_at: new Date().toISOString() },
        { onConflict: "thread_key,recipient" },
      );
  }
  return { reminded, errors };
}

function authorize(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Remind, then cancel, single-payment orders nobody paid for: restock, void
 * vendor lines, tell the shopper. Bank-transfer claims ("manual-claim") wait
 * for an admin, and split orders have their own expiry job. A Paystack payment
 * that lands later is flagged for refund by confirmOrderPayment.
 */
export async function GET(request: Request) {
  if (!authorize(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) return Response.json({ error: "Admin client not configured" }, { status: 500 });

  const reminders = await remindUnpaid(db);

  const cutoff = new Date(Date.now() - ABANDON_AFTER_HOURS * 3600_000).toISOString();
  const { data: orders, error } = await db
    .from("orders")
    .select("id")
    .in("payment_status", ["unpaid", "pending"])
    .neq("status", "cancelled")
    .or("payment_mode.is.null,payment_mode.eq.single")
    .or("payment_reference.is.null,payment_reference.neq.manual-claim")
    .lt("created_at", cutoff)
    .limit(100);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let cancelled = 0;
  const errors: string[] = [];
  for (const order of orders ?? []) {
    try {
      const done = await adminCancel(
        String(order.id),
        "Payment wasn't completed within 2 days, so we released the items. You're welcome to order again any time.",
        { requireUnpaid: true },
      );
      if (done) cancelled += 1;
    } catch (err) {
      errors.push(`${order.id}: ${err instanceof Error ? err.message : "failed"}`);
    }
  }
  return Response.json({
    checked: orders?.length ?? 0,
    cancelled,
    reminded: reminders.reminded,
    errors: [...reminders.errors, ...errors],
  });
}
