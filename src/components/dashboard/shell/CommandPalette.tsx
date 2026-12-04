"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardNavItem } from "@/lib/dashboard/nav";
import { NavIcon } from "@/components/dashboard/shell/NavIcon";
import { startNavProgress } from "@/components/dashboard/shell/NavProgress";
import { Spinner } from "@/components/ui/Spinner";
import { IconArrowRight, IconSearch } from "@/components/ui/Icons";

export type SearchHit = {
  href: string;
  title: string;
  subtitle?: string;
  meta?: string;
};

export type SearchGroup = { label: string; items: SearchHit[] };

type Row = SearchHit & { group: string; icon?: DashboardNavItem["icon"] };

type Props = {
  open: boolean;
  onClose: () => void;
  pages: DashboardNavItem[];
  /** API that returns { groups: SearchGroup[] } for ?q=. Leave out to search pages only. */
  searchEndpoint?: string;
  placeholder?: string;
};

function matchesPage(item: DashboardNavItem, q: string) {
  const hay = `${item.label} ${item.group ?? ""} ${item.keywords ?? ""}`.toLowerCase();
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function CommandPalette(props: Props) {
  if (!props.open) return null;
  return <PaletteBody {...props} />;
}

function PaletteBody({ onClose, pages, searchEndpoint, placeholder }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState(0);

  // Focus when it opens.
  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(t);
  }, []);

  // Records search, debounced.
  useEffect(() => {
    const q = query.trim();
    if (!searchEndpoint || q.length < 2) return;
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`${searchEndpoint}?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as { groups?: SearchGroup[] };
        setGroups(json.groups ?? []);
      } catch {
        if (!controller.signal.aborted) setGroups([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [query, searchEndpoint]);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const pageRows: Row[] = (q ? pages.filter((p) => matchesPage(p, q)) : pages)
      .slice(0, q ? 6 : 20)
      .map((p) => ({ href: p.href, title: p.label, subtitle: p.group, group: "Go to", icon: p.icon }));
    const recordRows: Row[] = (q.length < 2 ? [] : groups).flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));
    return [...recordRows, ...pageRows];
  }, [groups, pages, query]);

  const go = useCallback(
    (row: Row | undefined) => {
      if (!row) return;
      onClose();
      startNavProgress();
      router.push(row.href);
    },
    [onClose, router],
  );

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((c) => Math.min(rows.length - 1, c + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(rows[cursor]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  // Keep the highlighted row in view.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-row="${cursor}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const q = query.trim();
  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button type="button" className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" aria-label="Close search" onClick={onClose} />
      <div className="relative flex max-h-[75vh] w-full max-w-[620px] flex-col overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
        <div className="flex items-center gap-3 border-b border-kay-border-light px-4">
          {loading ? <Spinner className="h-[18px] w-[18px] text-kay-gold" /> : <IconSearch className="h-[18px] w-[18px] text-kay-subtle" />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setCursor(0);
              if (searchEndpoint && next.trim().length >= 2) setLoading(true);
              else setLoading(false);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder ?? "Search orders, products, vendors, people…"}
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-kay-fg outline-none placeholder:text-kay-subtle"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="hidden rounded-md border border-kay-border px-1.5 py-0.5 text-[10px] font-medium text-kay-subtle sm:inline">Esc</kbd>
        </div>

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {rows.length === 0 ? (
            <p className="px-3 py-10 text-center text-[13px] text-kay-muted">
              {loading ? "Searching…" : q.length < 2 && searchEndpoint ? "Keep typing…" : `Nothing found for “${q}”`}
            </p>
          ) : (
            rows.map((row, i) => {
              const header = row.group !== lastGroup ? row.group : null;
              lastGroup = row.group;
              const selected = i === cursor;
              return (
                <div key={`${row.group}-${row.href}-${i}`}>
                  {header && (
                    <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-kay-subtle first:pt-1">
                      {header}
                    </p>
                  )}
                  <button
                    type="button"
                    data-row={i}
                    onMouseMove={() => setCursor(i)}
                    onClick={() => go(row)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      selected ? "bg-kay-surface text-kay-fg" : "text-kay-fg"
                    }`}
                  >
                    {row.icon ? (
                      <span className="text-kay-subtle">
                        <NavIcon name={row.icon} className="h-4 w-4" />
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{row.title}</span>
                      {row.subtitle && <span className="block truncate text-[12px] text-kay-muted">{row.subtitle}</span>}
                    </span>
                    {row.meta && (
                      <span className="shrink-0 rounded-full bg-kay-surface px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-kay-muted">
                        {row.meta}
                      </span>
                    )}
                    <IconArrowRight className={`h-3.5 w-3.5 shrink-0 ${selected ? "text-kay-gold" : "text-transparent"}`} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden items-center gap-4 border-t border-kay-border-light px-4 py-2 text-[11px] text-kay-subtle sm:flex">
          <span>↑ ↓ to move</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
