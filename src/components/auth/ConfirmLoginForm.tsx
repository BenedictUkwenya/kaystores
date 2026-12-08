"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { OTPInput } from "@/components/auth/OTPInput";
import { Spinner } from "@/components/ui/Spinner";
import { AUTH_OTP_LENGTH } from "@/lib/auth/otp";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type Props = { maskedEmail: string; next: string };

async function stepUp(body: object) {
  const res = await fetch("/api/auth/step-up", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; alreadySent?: boolean };
  return { ok: res.ok, ...data };
}

export function ConfirmLoginForm({ maskedEmail, next }: Props) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [sending, setSending] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const sentOnce = useRef(false);

  async function send(isResend: boolean) {
    setSending(true);
    setError("");
    const result = await stepUp({ action: "send" }).catch(() => ({ ok: false, error: "Network error." }));
    setSending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not send the code.");
      return;
    }
    if (isResend) {
      setInfo("alreadySent" in result && result.alreadySent ? "A code was sent less than a minute ago. Check your inbox." : "New code sent.");
    }
  }

  useEffect(() => {
    if (sentOnce.current) return;
    sentOnce.current = true;
    void send(false);
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.length < AUTH_OTP_LENGTH) {
      setError(`Enter the ${AUTH_OTP_LENGTH}-digit code.`);
      return;
    }
    setVerifying(true);
    setError("");
    setInfo("");
    const result = await stepUp({ action: "verify", code }).catch(() => ({ ok: false, error: "Network error." }));
    if (!result.ok) {
      setVerifying(false);
      setError(result.error ?? "That code didn't work.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function signOut() {
    setSigningOut(true);
    await createBrowserSupabase()?.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div>
      <h1 className="font-serif text-[32px] text-kay-fg sm:text-[36px]">Confirm it&rsquo;s you</h1>
      <p className="mt-2 text-[14px] text-kay-muted">
        For your security, we&rsquo;ve emailed a sign-in code to{" "}
        <span className="font-medium text-kay-fg">{maskedEmail}</span>.
      </p>
      <p className="mt-2 text-[13px] text-kay-subtle">
        We ask now and then, and whenever you sign in on a new device. Check Spam or Promotions if
        it&rsquo;s not there in a minute.
      </p>

      <form onSubmit={verify} className="mt-8">
        <OTPInput length={AUTH_OTP_LENGTH} value={code} onChange={setCode} disabled={verifying} />

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-[13px] text-red-700">
            {error}
          </p>
        )}
        {info && !error && <p className="mt-4 text-center text-[13px] text-emerald-700">{info}</p>}

        <button
          type="submit"
          disabled={verifying || code.length < AUTH_OTP_LENGTH}
          className="mt-8 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-kay-accent text-[14px] font-medium text-kay-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {verifying && <Spinner className="h-4 w-4" />}
          {verifying ? "Checking…" : "Continue"}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between text-[13px] text-kay-muted">
        <button
          type="button"
          onClick={() => send(true)}
          disabled={sending}
          className="inline-flex items-center gap-1.5 font-medium text-kay-gold underline hover:opacity-80 disabled:opacity-50"
        >
          {sending && <Spinner className="h-3 w-3" />}
          {sending ? "Sending…" : "Send a new code"}
        </button>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="underline hover:text-kay-fg disabled:opacity-50"
        >
          {signingOut ? "Signing out…" : "Not you? Sign out"}
        </button>
      </div>
    </div>
  );
}
