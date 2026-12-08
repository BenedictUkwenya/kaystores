"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useRefresh } from "@/hooks/useRefresh";
import {
  AUDIENCE_LABELS,
  BROADCAST_AUDIENCES,
  BROADCAST_TEMPLATES,
  type BroadcastAudience,
  type BroadcastDraft,
} from "@/lib/broadcasts/templates";

type Props = {
  counts: Record<BroadcastAudience, number>;
  myEmail: string;
};

type Notice = { kind: "ok" | "error"; text: string } | null;

const BLANK: BroadcastDraft = {
  audience: "everyone",
  subject: "",
  title: "",
  body: "Hi {name},\n\n",
  ctaLabel: "",
  ctaUrl: "",
};

const input =
  "mt-1 h-11 w-full rounded-xl border border-kay-border bg-kay-input-bg px-3 text-[14px] text-kay-fg focus:border-kay-fg focus:outline-none";

export function AdminBroadcastComposer({ counts: initialCounts, myEmail }: Props) {
  const { refresh } = useRefresh();
  const [templateId, setTemplateId] = useState(BROADCAST_TEMPLATES[0].id);
  const [draft, setDraft] = useState<BroadcastDraft>(BROADCAST_TEMPLATES[0].draft);
  const [counts, setCounts] = useState(initialCounts);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const count = counts[draft.audience];

  function update<K extends keyof BroadcastDraft>(key: K, value: BroadcastDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setConfirming(false);
    setDuplicate(false);
  }

  function pickTemplate(id: string) {
    setTemplateId(id);
    const t = BROADCAST_TEMPLATES.find((x) => x.id === id);
    setDraft(t ? t.draft : BLANK);
    setConfirming(false);
    setDuplicate(false);
    setNotice(null);
  }

  // Live preview: the exact email HTML, rendered on the server.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await fetch("/api/admin/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "preview", draft }),
          signal: controller.signal,
        });
        const data = (await res.json()) as { html?: string };
        if (res.ok && data.html) setPreviewHtml(data.html);
      } catch {
        // aborted or offline: keep the last preview
      } finally {
        if (!controller.signal.aborted) setPreviewLoading(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draft]);

  async function sendTest() {
    setTesting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "test", draft }),
      });
      const data = (await res.json()) as { error?: string; to?: string };
      setNotice(
        res.ok
          ? { kind: "ok", text: `Test sent to ${data.to ?? myEmail}. Check your inbox (and spam).` }
          : { kind: "error", text: data.error ?? "The test didn't send." },
      );
    } catch {
      setNotice({ kind: "error", text: "Network error. Try again." });
    } finally {
      setTesting(false);
    }
  }

  async function sendForReal(force = false) {
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "send", draft, confirmCount: count, force }),
      });
      const data = (await res.json()) as {
        error?: string;
        sent?: number;
        failed?: number;
        count?: number;
        duplicate?: boolean;
      };
      if (res.ok) {
        setConfirming(false);
        setDuplicate(false);
        setNotice({
          kind: "ok",
          text: `Sent to ${data.sent} ${data.sent === 1 ? "person" : "people"}${
            data.failed ? `. ${data.failed} couldn't be sent` : ""
          }.`,
        });
        refresh();
        return;
      }
      if (typeof data.count === "number") {
        setCounts((c) => ({ ...c, [draft.audience]: data.count! }));
      }
      if (data.duplicate) setDuplicate(true);
      setNotice({ kind: "error", text: data.error ?? "Nothing was sent." });
    } catch {
      setNotice({ kind: "error", text: "Network error. Nothing may have been sent; check the history before retrying." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <div className="min-w-0 space-y-6">
        <div>
          <p className="text-[12px] font-medium text-kay-muted">Start from</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...BROADCAST_TEMPLATES.map((t) => ({ id: t.id, label: t.label })), { id: "blank", label: "Blank" }].map(
              (t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTemplate(t.id)}
                  className={`rounded-full border px-4 py-2 text-[13px] transition-colors ${
                    templateId === t.id
                      ? "border-kay-fg bg-kay-fg text-kay-bg"
                      : "border-kay-border text-kay-fg hover:border-kay-fg"
                  }`}
                >
                  {t.label}
                </button>
              ),
            )}
          </div>
        </div>

        <fieldset>
          <legend className="text-[12px] font-medium text-kay-muted">Send to</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {BROADCAST_AUDIENCES.map((a) => (
              <label
                key={a}
                className={`cursor-pointer rounded-2xl border p-3.5 transition-colors ${
                  draft.audience === a ? "border-kay-fg bg-kay-surface" : "border-kay-border-light hover:border-kay-border"
                }`}
              >
                <input
                  type="radio"
                  name="audience"
                  value={a}
                  checked={draft.audience === a}
                  onChange={() => update("audience", a)}
                  className="sr-only"
                />
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-medium text-kay-fg">{AUDIENCE_LABELS[a].label}</span>
                  <span className="text-[13px] tabular-nums text-kay-gold">{counts[a]}</span>
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-kay-subtle">{AUDIENCE_LABELS[a].hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-[13px] text-kay-muted">
          Subject line
          <input className={input} value={draft.subject} onChange={(e) => update("subject", e.target.value)} />
        </label>

        <label className="block text-[13px] text-kay-muted">
          Heading
          <input className={input} value={draft.title} onChange={(e) => update("title", e.target.value)} />
        </label>

        <label className="block text-[13px] text-kay-muted">
          Message
          <textarea
            rows={12}
            value={draft.body}
            onChange={(e) => update("body", e.target.value)}
            className="mt-1 w-full rounded-xl border border-kay-border bg-kay-input-bg px-3 py-2.5 text-[14px] leading-relaxed text-kay-fg focus:border-kay-fg focus:outline-none"
          />
          <span className="mt-1 block text-[12px] text-kay-subtle">
            Leave a blank line between paragraphs. <code className="rounded bg-kay-surface px-1">{"{name}"}</code> becomes
            each person&rsquo;s first name (for vendors, their contact&rsquo;s first name).
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
          <label className="block text-[13px] text-kay-muted">
            Button text
            <input className={input} value={draft.ctaLabel} onChange={(e) => update("ctaLabel", e.target.value)} />
          </label>
          <label className="block text-[13px] text-kay-muted">
            Button link
            <input
              className={input}
              value={draft.ctaUrl}
              placeholder="/gifts or https://…"
              onChange={(e) => update("ctaUrl", e.target.value)}
            />
          </label>
        </div>

        <div className="rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-4">
          {confirming ? (
            <div className="space-y-3">
              <p className="text-[14px] text-kay-fg">
                {duplicate ? (
                  <>This went out less than an hour ago. Send it to all <strong>{count}</strong> again?</>
                ) : (
                  <>
                    Email <strong>{count}</strong> {count === 1 ? "person" : "people"} (
                    {AUDIENCE_LABELS[draft.audience].label.toLowerCase()}) now? This can&rsquo;t be undone.
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" loading={sending} onClick={() => sendForReal(duplicate)}>
                  {sending ? "Sending…" : duplicate ? "Yes, send again" : `Yes, send to ${count}`}
                </Button>
                <Button size="sm" variant="ghost" disabled={sending} onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" loading={testing} onClick={sendTest}>
                Send me a test
              </Button>
              <Button size="sm" disabled={count === 0} onClick={() => setConfirming(true)}>
                Send to {count} {count === 1 ? "person" : "people"}…
              </Button>
              <span className="text-[12px] text-kay-subtle">The test goes to {myEmail}.</span>
            </div>
          )}
          {notice && (
            <p
              role="status"
              className={`mt-3 text-[13px] ${notice.kind === "ok" ? "text-emerald-700" : "text-red-600"}`}
            >
              {notice.text}
              {duplicate && !confirming && (
                <button type="button" onClick={() => setConfirming(true)} className="ml-2 underline">
                  Send again anyway
                </button>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="min-w-0 xl:sticky xl:top-6 xl:self-start">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-medium text-kay-muted">Preview</p>
          {previewLoading && <Spinner className="h-3.5 w-3.5 text-kay-subtle" label="Updating preview" />}
        </div>
        <p className="mt-1 truncate text-[13px] text-kay-fg">
          <span className="text-kay-subtle">Subject:</span> {draft.subject || "—"}
        </p>
        <div className="mt-2 overflow-hidden rounded-2xl border border-kay-border-light bg-[#f9f7f2]">
          {previewHtml ? (
            <iframe
              title="Email preview"
              srcDoc={previewHtml}
              sandbox=""
              className="block h-[640px] w-full"
            />
          ) : (
            <div className="flex h-[640px] items-center justify-center text-[13px] text-kay-subtle">
              Loading preview…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
