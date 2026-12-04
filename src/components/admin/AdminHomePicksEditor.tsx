"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Toggle } from "@/components/ui/Toggle";
import { formatNaira } from "@/lib/data/home";
import type { HomePicksConfig } from "@/lib/storefront/home-picks";

export type PickerProduct = {
  id: string;
  name: string;
  brand: string;
  price: number;
  image: string | null;
};

const MAX = 16;

const inputClass =
  "mt-1 h-11 w-full rounded-xl border border-kay-border bg-kay-input-bg px-3 text-[14px] text-kay-fg outline-none focus:border-kay-fg";

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-kay-border-light bg-kay-surface">
      {src ? (
        <Image src={src} alt={alt} width={48} height={48} className="h-full w-full object-cover" />
      ) : null}
    </div>
  );
}

export function AdminHomePicksEditor({
  initial,
  catalogue,
}: {
  initial: HomePicksConfig;
  catalogue: PickerProduct[];
}) {
  const [config, setConfig] = useState<HomePicksConfig>(initial);
  const [saved, setSaved] = useState<string>(JSON.stringify(initial));
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const byId = useMemo(() => new Map(catalogue.map((p) => [p.id, p])), [catalogue]);
  const picked = config.productIds.map((id) => byId.get(id)).filter(Boolean) as PickerProduct[];
  const missing = config.productIds.filter((id) => !byId.has(id));
  const dirty = JSON.stringify(config) !== saved;

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const chosen = new Set(config.productIds);
    const pool = catalogue.filter((p) => !chosen.has(p.id));
    const list = needle
      ? pool.filter(
          (p) =>
            p.name.toLowerCase().includes(needle) || p.brand.toLowerCase().includes(needle),
        )
      : pool;
    return list.slice(0, 24);
  }, [catalogue, config.productIds, query]);

  function patch(next: Partial<HomePicksConfig>) {
    setMessage(null);
    setConfig((cur) => ({ ...cur, ...next }));
  }

  function add(id: string) {
    if (config.productIds.length >= MAX) return;
    const productIds = [...config.productIds, id];
    patch({ productIds, count: Math.max(config.count, productIds.length) });
  }

  function remove(id: string) {
    patch({ productIds: config.productIds.filter((x) => x !== id) });
  }

  function move(id: string, delta: -1 | 1) {
    const ids = [...config.productIds];
    const from = ids.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    patch({ productIds: ids });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/storefront", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          homePicks: { ...config, productIds: config.productIds.filter((id) => byId.has(id)) },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      setConfig(data.homePicks);
      setSaved(JSON.stringify(data.homePicks));
      setMessage({ kind: "ok", text: "Saved. The home page shows it on the next visit." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setSaving(false);
    }
  }

  const randomSlots = config.fillWithRandom ? Math.max(0, config.count - picked.length) : 0;
  const shownPicked = Math.min(picked.length, config.count);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[13px] text-kay-muted">
          Title
          <input
            value={config.title}
            maxLength={80}
            onChange={(e) => patch({ title: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="block text-[13px] text-kay-muted">
          Line under the title (optional)
          <input
            value={config.subtitle}
            maxLength={160}
            placeholder="e.g. Our team's favourites this week"
            onChange={(e) => patch({ subtitle: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="block text-[13px] text-kay-muted">
          &ldquo;View all&rdquo; text
          <input
            value={config.viewAllLabel}
            maxLength={40}
            onChange={(e) => patch({ viewAllLabel: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="block text-[13px] text-kay-muted">
          &ldquo;View all&rdquo; goes to
          <input
            value={config.viewAllHref}
            placeholder="/gifts"
            onChange={(e) => patch({ viewAllHref: e.target.value })}
            className={inputClass}
          />
        </label>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-lg border border-kay-border-light bg-kay-surface/50 px-4 py-3.5">
          <label className="text-[13px] font-medium text-kay-fg" htmlFor="home-picks-count">
            Slides to show
          </label>
          <div className="mt-2 flex items-center gap-3">
            <input
              id="home-picks-count"
              type="range"
              min={1}
              max={MAX}
              value={config.count}
              onChange={(e) => patch({ count: Number(e.target.value) })}
              className="w-full accent-[var(--kay-gold)]"
            />
            <span className="w-6 text-right text-[14px] font-medium text-kay-fg">
              {config.count}
            </span>
          </div>
        </div>
        <Toggle
          id="home-picks-fill"
          label="Fill empty slots at random"
          description="Off: only your picks show."
          checked={config.fillWithRandom}
          onChange={(fillWithRandom) => patch({ fillWithRandom })}
        />
        <Toggle
          id="home-picks-autoplay"
          label="Slide automatically"
          description="Moves every 4 seconds until a shopper hovers."
          checked={config.autoplay}
          onChange={(autoplay) => patch({ autoplay })}
        />
      </div>

      <p className="text-[13px] text-kay-muted">
        Shoppers will see <strong className="text-kay-fg">{shownPicked}</strong> of your picks
        {randomSlots > 0 ? (
          <>
            {" "}
            then <strong className="text-kay-fg">{randomSlots}</strong> random{" "}
            {randomSlots === 1 ? "product" : "products"}
          </>
        ) : null}
        .
        {picked.length > config.count
          ? ` ${picked.length - config.count} pick${picked.length - config.count === 1 ? "" : "s"} past slide ${config.count} won't show.`
          : ""}
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-[13px] font-medium uppercase tracking-[0.12em] text-kay-subtle">
            On the carousel ({picked.length}/{MAX})
          </h3>
          {picked.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-kay-border px-4 py-8 text-center text-[13px] text-kay-muted">
              Nothing picked yet.{" "}
              {config.fillWithRandom
                ? "The carousel shows a random mix."
                : "Add products, or the carousel will be empty."}
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-kay-border-light rounded-xl border border-kay-border-light">
              {picked.map((product, i) => (
                <li
                  key={product.id}
                  className={`flex items-center gap-3 px-3 py-2.5 ${i >= config.count ? "opacity-45" : ""}`}
                >
                  <span className="w-5 text-center text-[12px] text-kay-subtle">{i + 1}</span>
                  <Thumb src={product.image} alt={product.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] text-kay-fg">{product.name}</p>
                    <p className="truncate text-[12px] text-kay-muted">
                      {product.brand} · {formatNaira(product.price)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(product.id, -1)}
                      disabled={i === 0}
                      aria-label={`Move ${product.name} up`}
                      className="h-8 w-8 rounded-full border border-kay-border text-kay-muted hover:text-kay-fg disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(product.id, 1)}
                      disabled={i === picked.length - 1}
                      aria-label={`Move ${product.name} down`}
                      className="h-8 w-8 rounded-full border border-kay-border text-kay-muted hover:text-kay-fg disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="h-8 rounded-full px-2.5 text-[12px] text-kay-subtle hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {missing.length > 0 && (
            <p className="mt-2 text-[12px] text-kay-muted">
              {missing.length} earlier pick{missing.length === 1 ? " is" : "s are"} no longer live
              and will be dropped when you save.
            </p>
          )}
        </div>

        <div>
          <h3 className="text-[13px] font-medium uppercase tracking-[0.12em] text-kay-subtle">
            Add products
          </h3>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or vendor"
            className={inputClass}
          />
          <ul className="mt-3 max-h-[420px] divide-y divide-kay-border-light overflow-y-auto rounded-xl border border-kay-border-light">
            {results.length === 0 ? (
              <li className="px-4 py-6 text-center text-[13px] text-kay-muted">No matches.</li>
            ) : (
              results.map((product) => (
                <li key={product.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Thumb src={product.image} alt={product.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] text-kay-fg">{product.name}</p>
                    <p className="truncate text-[12px] text-kay-muted">
                      {product.brand} · {formatNaira(product.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => add(product.id)}
                    disabled={config.productIds.length >= MAX}
                    className="h-8 shrink-0 rounded-full border border-kay-fg px-3 text-[12px] font-medium text-kay-fg hover:bg-kay-fg hover:text-kay-bg disabled:opacity-30"
                  >
                    Add
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || !dirty}
          className="h-11 rounded-full bg-kay-accent px-6 text-[13px] font-medium text-kay-accent-fg disabled:opacity-40"
        >
          {saving ? "Saving…" : dirty ? "Save carousel" : "Saved"}
        </button>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="text-[13px] text-kay-muted underline-offset-4 hover:text-kay-fg hover:underline"
        >
          Open home page ↗
        </a>
        {message && (
          <p
            className={`text-[13px] ${message.kind === "ok" ? "text-emerald-700" : "text-red-600"}`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
