"use client";

import { useRefresh } from "@/hooks/useRefresh";
import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { WithdrawalRequest } from "@/types/dashboard";

type Props = { withdrawal: WithdrawalRequest };

export function AdminWithdrawalActions({ withdrawal }: Props) {
  const { refresh, refreshing } = useRefresh();
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [loadingRequest, setLoading] = useState(false);
  const loading = loadingRequest || refreshing;
  const [running, setRunning] = useState<string | null>(null);

  async function update(status: string) {
    setLoading(true);
    setRunning(status);
    try {
      const res = await fetch(`/api/admin/withdrawals/${withdrawal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          paymentReference: reference,
          adminNote: note,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Update failed");
      }
      refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <Input
        label="Payment reference"
        value={reference}
        onChange={(e) => setReference(e.target.value)}
      />
      <Input label="Admin note" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {withdrawal.status === "pending" && (
          <Button type="button" size="sm" loading={loading && running === "approved"} disabled={loading} onClick={() => update("approved")}>
            Approve
          </Button>
        )}
        <Button type="button" size="sm" loading={loading && running === "paid"} disabled={loading} onClick={() => update("paid")}>
          Mark paid
        </Button>
        <Button type="button" size="sm" variant="secondary" loading={loading && running === "rejected"} disabled={loading} onClick={() => update("rejected")}>
          Reject
        </Button>
      </div>
    </div>
  );
}
