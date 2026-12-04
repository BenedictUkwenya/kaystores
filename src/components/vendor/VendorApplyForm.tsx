"use client";
import { useRefresh } from "@/hooks/useRefresh";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import {
  clearVendorApplyDraft,
  readVendorApplyDraft,
  submitVendorApplicationRequest,
} from "@/lib/vendor/apply-draft";
import { isValidNin } from "@/lib/vendor/nin";

export function VendorApplyForm() {
  const { router, refresh, refreshing } = useRefresh();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("token") ?? "";

  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [catalogDescription, setCatalogDescription] = useState("");
  const [nin, setNin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadingRequest, setLoading] = useState(false);
  const loading = loadingRequest || refreshing;
  const [success, setSuccess] = useState<"pending" | "approved" | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      await fetch("/api/auth/redeem-invites", { method: "POST" }).catch(
        () => null,
      );

      const draft = readVendorApplyDraft();
      if (!draft) {
        if (!cancelled) setBootstrapping(false);
        return;
      }

      setBusinessName(draft.businessName);
      setContactName(draft.contactName);
      setContactEmail(draft.contactEmail);
      setContactPhone(draft.contactPhone);
      setCatalogDescription(draft.catalogDescription);
      if (draft.nin) setNin(draft.nin);

      try {
        const result = await submitVendorApplicationRequest({
          ...draft,
          inviteToken: inviteToken || draft.inviteToken,
        });
        if (!cancelled) {
          clearVendorApplyDraft();
          if (result.status === "approved") {
            router.replace("/vendor");
            refresh();
            return;
          }
          setSuccess("pending");
          refresh();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Sign in and submit your application below.",
          );
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [inviteToken, router, refresh]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!inviteToken && !isValidNin(nin)) {
      setError("Enter a valid 11-digit NIN.");
      return;
    }

    setLoading(true);

    try {
      await fetch("/api/auth/redeem-invites", { method: "POST" }).catch(
        () => null,
      );
      const result = await submitVendorApplicationRequest({
        businessName,
        contactName,
        contactEmail,
        contactPhone,
        catalogDescription,
        nin: inviteToken ? undefined : nin,
        inviteToken: inviteToken || undefined,
      });
      clearVendorApplyDraft();
      if (result.status === "approved") {
        router.replace("/vendor");
        refresh();
        return;
      }
      setSuccess("pending");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application failed");
    } finally {
      setLoading(false);
    }
  }

  if (bootstrapping) {
    return (
      <p className="text-[14px] text-kay-muted">
        Completing your vendor application…
      </p>
    );
  }

  if (success === "pending") {
    return (
      <div className="rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-8 text-center shadow-[var(--kay-card-shadow)]">
        <p className="font-serif text-[28px] text-kay-fg">Application received</p>
        <p className="mt-3 text-[14px] text-kay-muted">
          Our team will review your application within 1–2 business days. You will
          receive an email when approved or if we need to pass for now.
        </p>
        <Link
          href="/account"
          className="mt-8 inline-flex h-11 items-center justify-center rounded-full border border-kay-fg px-8 text-[13px] font-medium"
        >
          Back to account
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-6 shadow-[var(--kay-card-shadow)] sm:p-8"
    >
      {inviteToken && (
        <p className="rounded-lg border border-kay-gold/30 bg-kay-gold-light/40 px-4 py-3 text-[13px] text-kay-fg">
          You were invited by Kay. Complete this short profile and you&apos;ll be
          approved automatically — no KYC queue.
        </p>
      )}

      {!inviteToken && (
        <p className="rounded-lg border border-kay-border-light bg-kay-surface px-4 py-3 text-[13px] text-kay-muted">
          New here?{" "}
          <Link
            href="/signup?intent=vendor"
            className="font-medium text-kay-gold hover:underline"
          >
            Sign up and apply in one step
          </Link>
          . Self-applications require NIN and Kay review.
        </p>
      )}

      <Input
        label="Business name"
        value={businessName}
        onChange={(e) => setBusinessName(e.target.value)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Contact name"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          required
        />
        <Input
          label="Contact email"
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          required
        />
      </div>
      <Input
        label="Phone"
        value={contactPhone}
        onChange={(e) => setContactPhone(e.target.value)}
        required
      />
      {!inviteToken && (
        <Input
          label="NIN"
          inputMode="numeric"
          autoComplete="off"
          value={nin}
          onChange={(e) =>
            setNin(e.target.value.replace(/\D/g, "").slice(0, 11))
          }
          placeholder="11-digit National Identification Number"
          required
        />
      )}
      <Textarea
        label="Catalog description"
        value={catalogDescription}
        onChange={(e) => setCatalogDescription(e.target.value)}
        hint="What products do you sell? Brands, categories, price range."
        rows={4}
        required
      />

      {error && (
        <p className="text-[13px] text-red-600" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading
          ? "Submitting…"
          : inviteToken
            ? "Complete profile & enter portal"
            : "Submit application"}
      </Button>
    </form>
  );
}
