"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/Toggle";
import {
  isSeasonOn,
  seasonPhase,
  type SeasonConfig,
  type SeasonMode,
} from "@/lib/season";

const MODES: { value: SeasonMode; label: string; hint: string }[] = [
  { value: "auto", label: "Auto", hint: "1 Dec – 6 Jan" },
  { value: "on", label: "On", hint: "Show it now" },
  { value: "off", label: "Off", hint: "Hide it" },
];

const PHASE_LABEL = {
  advent: "Counting down to Christmas",
  christmas: "Merry Christmas",
  countdown: "Counting down to New Year",
  newyear: "Happy New Year",
} as const;

export function AdminSeasonForm({ initial }: { initial: SeasonConfig }) {
  const [config, setConfig] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const dirty = JSON.stringify(config) !== saved;
  const live = isSeasonOn(config);

  function patch(next: Partial<SeasonConfig>) {
    setMessage(null);
    setConfig((cur) => ({ ...cur, ...next }));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/storefront", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ season: config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      const next = { ...data.season, deliveryCutoff: data.season.deliveryCutoff || config.deliveryCutoff };
      setConfig(next);
      setSaved(JSON.stringify(next));
      setMessage({ kind: "ok", text: "Saved. Shoppers see the change within a minute." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Christmas theme" className="inline-flex rounded-full border border-kay-border p-1">
          {MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              role="radio"
              aria-checked={config.mode === mode.value}
              onClick={() => patch({ mode: mode.value })}
              className={`rounded-full px-4 py-2 text-[13px] transition-colors ${
                config.mode === mode.value
                  ? "bg-kay-fg text-kay-bg"
                  : "text-kay-muted hover:text-kay-fg"
              }`}
            >
              {mode.label}
              <span className="ml-1.5 hidden text-[11px] opacity-70 sm:inline">{mode.hint}</span>
            </button>
          ))}
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] ${
            live ? "bg-emerald-50 text-emerald-800" : "bg-kay-surface text-kay-muted"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-emerald-600" : "bg-kay-subtle"}`}
          />
          {live ? `Live now · ${PHASE_LABEL[seasonPhase()]}` : "Not showing right now"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle
          id="season-snow"
          label="Falling snow"
          description="Gentle gold snow across the shop. Shoppers can turn it off."
          checked={config.snow}
          onChange={(snow) => patch({ snow })}
        />
        <Toggle
          id="season-intro"
          label="Unwrap intro"
          description="A short gift-wrap reveal once per visit, after the Kay splash."
          checked={config.intro}
          onChange={(intro) => patch({ intro })}
        />
      </div>

      <label className="block max-w-xs text-[13px] text-kay-muted">
        Last day to order for Christmas delivery
        <input
          type="date"
          value={config.deliveryCutoff}
          onChange={(e) => patch({ deliveryCutoff: e.target.value })}
          className="mt-1 h-11 w-full rounded-xl border border-kay-border bg-kay-input-bg px-3 text-[14px] text-kay-fg"
        />
        <span className="mt-1 block text-[12px] text-kay-subtle">
          Shown on the festive bar and home page until that day ends.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || !dirty}
          className="h-11 rounded-full bg-kay-accent px-6 text-[13px] font-medium text-kay-accent-fg disabled:opacity-40"
        >
          {saving ? "Saving…" : dirty ? "Save Christmas settings" : "Saved"}
        </button>
        {message && (
          <p className={`text-[13px] ${message.kind === "ok" ? "text-emerald-700" : "text-red-600"}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
