"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { AuthLinkRow } from "@/components/auth/AuthLinks";
import { safeNextPath } from "@/lib/auth/safe-next";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const resetSuccess = searchParams.get("reset") === "success";
  const reason = searchParams.get("reason");
  const endedMessage =
    reason === "idle"
      ? "You were signed out because you hadn't used Kay in a while. Please sign in again."
      : reason === "expired"
        ? "For your security, please sign in again."
        : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not sign in. Try again.");
        setLoading(false);
        return;
      }
    } catch {
      setError("Network error. Check your connection and try again.");
      setLoading(false);
      return;
    }

    await fetch("/api/auth/redeem-invites", { method: "POST" }).catch(
      () => null,
    );

    router.push(next);
    router.refresh();
  }

  return (
    <div>
      <h1 className="font-serif text-[32px] text-kay-fg sm:text-[36px]">
        Welcome back
      </h1>
      <p className="mt-2 text-[14px] text-kay-muted">
        Welcome back! Please enter your details.
      </p>

      {endedMessage && !resetSuccess && (
        <p className="mt-4 rounded-lg border border-kay-border bg-kay-surface px-3 py-2 text-[13px] text-kay-fg">
          {endedMessage}
        </p>
      )}

      {resetSuccess && (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800">
          Password updated. You can sign in now.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input
          variant="checkout"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter email address"
          required
        />
        <Input
          variant="checkout"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
        />

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-kay-accent text-[14px] font-medium text-kay-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Login"}
        </button>
      </form>

      <AuthLinkRow
        left={{ text: "Forgot password?", href: "/forgot-password", linkText: "Reset" }}
        right={{ text: "New here?", href: "/signup", linkText: "Sign up" }}
      />
    </div>
  );
}
