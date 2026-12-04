"use client";
import { useRefresh } from "@/hooks/useRefresh";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Product } from "@/types/product";

type Props = { product: Product };

export function AdminProductReviewActions({ product }: Props) {
  const { refresh, refreshing } = useRefresh();
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [running, setRunning] = useState<"approve" | "reject" | null>(null);
  const [loadingRequest, setLoading] = useState(false);
  const loading = loadingRequest || refreshing;

  async function review(approved: boolean) {
    setLoading(true);
    setRunning(approved ? "approve" : "reject");
    try {
      const res = await fetch(`/api/admin/products/${product.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved, rejectionReason: reason }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Review failed");
      }
      refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Review failed");
    } finally {
      setLoading(false);
    }
  }

  if (rejecting) {
    return (
      <div className="flex w-full flex-col gap-2 sm:w-[280px]">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why? (the vendor sees this)"
          autoFocus
          className="h-9 w-full rounded-lg border border-kay-border bg-kay-input-bg px-3 text-[12px] text-kay-fg"
        />
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="secondary" loading={loading && running === "reject"} disabled={loading || !reason.trim()} onClick={() => review(false)}>
            Reject
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={loading} onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <Button type="button" size="sm" loading={loading && running === "approve"} disabled={loading} onClick={() => review(true)}>
        Approve
      </Button>
      <Button type="button" size="sm" variant="secondary" disabled={loading} onClick={() => setRejecting(true)}>
        Reject
      </Button>
    </div>
  );
}
