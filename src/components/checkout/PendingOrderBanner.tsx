"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  forgetCartPendingOrder,
  readCartPendingOrder,
} from "@/components/checkout/ClearCartOnPaid";
import { PaystackPayButton } from "@/components/payments/PaystackPayButton";
import { formatNaira } from "@/lib/data/home";
import { track } from "@/lib/analytics/client";
import { useCart } from "@/providers/CartProvider";

type Pending = {
  id: string;
  orderNumber: string;
  total: number;
  email: string;
};

/**
 * A shopper who backs out of Paystack lands on checkout again. Their order
 * already exists, so offer to finish paying it instead of starting over.
 */
export function PendingOrderBanner() {
  const { clearCart } = useCart();
  const [pending, setPending] = useState<Pending | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      const id = readCartPendingOrder();
      if (!id) {
        setPending(null);
        return;
      }
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 404) {
          forgetCartPendingOrder();
          setPending(null);
          return;
        }
        if (!res.ok) return;
        const order = await res.json();
        if (cancelled) return;
        if (order.paymentStatus === "paid") {
          forgetCartPendingOrder();
          clearCart();
          setPending(null);
          return;
        }
        if (order.status === "cancelled" || order.paymentMode === "split") {
          forgetCartPendingOrder();
          setPending(null);
          return;
        }
        setPending({
          id: order.id,
          orderNumber: order.orderNumber,
          total: Number(order.pricing?.grandTotal ?? 0),
          email: order.buyer?.email ?? "",
        });
        track("pending_order_shown", { order_id: order.id });
      } catch {
        // offline or blocked: just show the normal checkout
      }
    }

    void check();
    // Coming back from Paystack can restore this page from the back/forward cache.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) void check();
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", onShow);
    };
  }, [clearCart]);

  if (!pending) return null;

  return (
    <div
      role="status"
      className="rounded-xl border border-kay-gold/50 bg-kay-gold-light/40 p-4 sm:p-5"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-kay-gold">
        Your order is saved
      </p>
      <p className="mt-1.5 text-[14px] leading-relaxed text-kay-fg">
        Order <span className="font-medium">{pending.orderNumber}</span> is waiting for payment
        {pending.total > 0 && (
          <>
            {" "}of <span className="font-semibold">{formatNaira(pending.total)}</span>
          </>
        )}
        . Finish paying to confirm it. No need to fill this form again.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <PaystackPayButton
          kind="order"
          id={pending.id}
          email={pending.email || undefined}
          label={pending.total > 0 ? `Pay ${formatNaira(pending.total)}` : "Pay now"}
        />
        <Link
          href={`/order/${pending.id}`}
          className="text-[13px] font-medium text-kay-fg underline underline-offset-4"
        >
          View order
        </Link>
        <button
          type="button"
          onClick={() => {
            forgetCartPendingOrder();
            setPending(null);
          }}
          className="text-[13px] text-kay-muted underline underline-offset-4 hover:text-kay-fg"
        >
          Start a new order instead
        </button>
      </div>
    </div>
  );
}
