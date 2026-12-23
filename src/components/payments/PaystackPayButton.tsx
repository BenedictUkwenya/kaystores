"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { track } from "@/lib/analytics/client";

type Props = {
  kind: "order" | "concierge" | "table";
  id: string;
  email?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
};

export function PaystackPayButton({
  kind,
  id,
  email,
  label = "Pay with Paystack",
  className,
  disabled,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not start payment.");
      }
      if (data.link) {
        track("payment_started", { kind, id, retry: true });
        window.location.href = data.link;
        return;
      }
      throw new Error("Payment link was not returned.");
    } catch (err) {
      track("payment_start_failed", {
        kind,
        reason: err instanceof Error ? err.message.slice(0, 120) : "unknown",
      });
      setError(err instanceof Error ? err.message : "Payment failed.");
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        onClick={pay}
        disabled={disabled || loading}
        className={className}
      >
        {loading ? "Redirecting to Paystack…" : label}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-[12px] text-red-600">
          {error}
        </p>
      )}
    </>
  );
}

type ReturnProps = {
  reference: string;
};

/** Plain words for what Paystack reported, and what to do next. */
function returnMessage(status: string, reason: string): string {
  const r = reason.toLowerCase();
  if (status === "failed") {
    if (r.includes("fraud") || r.includes("risk")) {
      return "Paystack's security checks stopped this payment, and you have not been charged. This sometimes happens with larger amounts. Try another card or a bank transfer, or message us below and we'll help you pay another way.";
    }
    if (r.includes("insufficient")) {
      return "Your bank declined the payment for insufficient funds. You have not been charged. Try another card or pay by bank transfer.";
    }
    return `Your payment didn't go through${reason ? ` (${reason.replace(/\.$/, "")})` : ""}. You have not been charged. Tap Pay to try again, or message us below for help.`;
  }
  if (status === "abandoned") {
    return "Payment wasn't completed. Your order is saved. Tap Pay to finish when you're ready.";
  }
  if (status === "ongoing" || status === "pending" || status === "processing" || status === "queued") {
    return "Your payment is still processing. If you sent a bank transfer, it can take a few minutes. This page updates when you refresh.";
  }
  if (status === "reversed") {
    return "This payment was reversed by your bank. Tap Pay to try again.";
  }
  return "Payment not confirmed yet. If you completed payment, refresh in a moment.";
}

export function PaymentReturnVerifier({ reference }: ReturnProps) {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your payment…");

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch(
          `/api/payments/paystack/initialize?reference=${encodeURIComponent(reference)}`,
        );
        const data = await res.json();
        if (cancelled) return;
        if (data.paid) {
          track("payment_returned", { status: "success", reason: "" });
          setMessage("Payment confirmed. Thank you!");
          router.refresh();
          return;
        }
        const status = String(data.status ?? "unknown");
        const reason = typeof data.reason === "string" ? data.reason : "";
        track("payment_returned", { status, reason: reason.slice(0, 120) });
        setMessage(returnMessage(status, reason));
      } catch {
        if (!cancelled) {
          setMessage(
            "Could not verify payment. Contact support if you were charged.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reference, router]);

  return (
    <p className="rounded-lg border border-kay-gold/30 bg-kay-gold-light/30 px-4 py-3 text-[13px] text-kay-fg">
      {message}
    </p>
  );
}

/** Start Paystack checkout and redirect — used right after placing an order. */
export async function redirectToPaystackCheckout(input: {
  kind: "order" | "concierge" | "table";
  id: string;
  email?: string;
  delivery?: Record<string, string>;
}): Promise<void> {
  const res = await fetch("/api/payments/paystack/initialize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Could not start payment.");
  }
  if (!data.link) {
    throw new Error("Payment link was not returned.");
  }
  track("payment_started", { kind: input.kind, id: input.id });
  window.location.href = data.link;
}
