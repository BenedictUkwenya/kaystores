import { createAdminClient } from "@/lib/supabase/admin";
import { adminCancel } from "@/lib/orders/admin-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Unpaid orders older than this are cancelled so their reserved stock goes back on sale. */
const ABANDON_AFTER_HOURS = 24;

function authorize(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Cancel single-payment orders nobody paid for within a day: restock, void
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
        "Payment wasn't completed within 24 hours, so we released the items. You're welcome to order again any time.",
        { requireUnpaid: true },
      );
      if (done) cancelled += 1;
    } catch (err) {
      errors.push(`${order.id}: ${err instanceof Error ? err.message : "failed"}`);
    }
  }
  return Response.json({ checked: orders?.length ?? 0, cancelled, errors });
}
