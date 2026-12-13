"use client";

import { useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconSearch, IconX } from "@/components/ui/Icons";
import { Spinner } from "@/components/ui/Spinner";
import { formatNaira } from "@/lib/data/home";
import { tokenize } from "@/lib/search/fuzzy";
import {
  forgetRecentSearches,
  getPlacesIndex,
  loadSearchIndex,
  readRecentSearches,
  rememberSearch,
  type LoadedSearch,
} from "@/lib/search/client-index";
import { SEARCH_PLACES, type IndexedProduct, type SearchPlace } from "@/lib/search/catalog";

type Props = {
  variant: "header" | "page";
  initialQuery?: string;
  autoFocus?: boolean;
  placeholder?: string;
  inputId?: string;
  /** Header only: close the search field (Esc, or blur while empty). */
  onDismiss?: () => void;
  /** Page only: query params to keep when submitting (filters, sort). */
  preserveParams?: Record<string, string | undefined>;
};

type Row =
  | { kind: "place"; place: SearchPlace }
  | { kind: "product"; product: IndexedProduct }
  | { kind: "recent"; query: string }
  | { kind: "all"; query: string };

const MAX_PRODUCTS = 6;
const MAX_PLACES = 3;
const POPULAR_HREFS = ["/drinks", "/table", "/gifts/recipient/for-her", "/gifts/recipient/for-him"];
const POPULAR: SearchPlace[] = POPULAR_HREFS.map((href) => SEARCH_PLACES.find((p) => p.href === href)).filter(
  (p): p is SearchPlace => Boolean(p),
);

/** Bold the start of each word that the shopper's words match. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  return (
    <>
      {text.split(/(\s+)/).map((part, i) => {
        const lower = part.toLowerCase();
        const w = words.find((t) => t && lower.startsWith(t));
        if (!w) return <span key={i}>{part}</span>;
        return (
          <span key={i}>
            <strong className="font-semibold text-kay-fg">{part.slice(0, w.length)}</strong>
            {part.slice(w.length)}
          </span>
        );
      })}
    </>
  );
}

export function SearchBox({
  variant,
  initialQuery = "",
  autoFocus,
  placeholder = "Search gifts, brands, drinks…",
  inputId,
  onDismiss,
  preserveParams,
}: Props) {
  const router = useRouter();
  const listId = useId();
  const autoId = useId();
  const id = inputId ?? `search-${autoId}`;
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [index, setIndex] = useState<LoadedSearch | null>(null);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [box, setBox] = useState<{ top: number; right: number; width: number } | null>(null);
  const deferred = useDeferredValue(query);

  const ensureIndex = useCallback(() => {
    if (index) return;
    loadSearchIndex()
      .then((loaded) => {
        setIndex(loaded);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [index]);

  function openPanel() {
    setRecent(readRecentSearches());
    setOpen(true);
    ensureIndex();
  }

  // Header: the panel hangs below the field, but sized to the screen.
  const measure = useCallback(() => {
    if (variant !== "header" || !formRef.current) return;
    const r = formRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const width = Math.min(440, vw - 24);
    setBox({ top: r.bottom + 8, right: Math.max(12, Math.min(vw - r.right, vw - width - 12)), width });
  }, [variant]);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [open, measure]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const words = useMemo(() => tokenize(deferred), [deferred]);
  const hasQuery = deferred.trim().length > 0;

  const rows: Row[] = useMemo(() => {
    if (!hasQuery) {
      return [
        ...recent.map((q) => ({ kind: "recent" as const, query: q })),
        ...POPULAR.map((place) => ({ kind: "place" as const, place })),
      ];
    }
    const placeHits = getPlacesIndex()
      .search(deferred, MAX_PLACES)
      .filter((h) => h.exact)
      .map((h) => ({ kind: "place" as const, place: h.item }));
    const productHits = index
      ? index.products.search(deferred, MAX_PRODUCTS).map((h) => ({ kind: "product" as const, product: h.item }))
      : [];
    return [...placeHits, ...productHits, { kind: "all" as const, query: deferred.trim() }];
  }, [hasQuery, deferred, index, recent]);

  const productRows = rows.filter((r) => r.kind === "product").length;

  function go(href: string, remember?: string) {
    if (remember) rememberSearch(remember);
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    onDismiss?.();
    router.push(href);
  }

  function searchHref(q: string) {
    const params = new URLSearchParams();
    if (preserveParams) {
      for (const [key, value] of Object.entries(preserveParams)) {
        if (value && key !== "q" && key !== "page") params.set(key, value);
      }
    }
    if (q.trim()) params.set("q", q.trim());
    const qs = params.toString();
    return qs ? `/search?${qs}` : "/search";
  }

  function choose(row: Row) {
    if (row.kind === "place") go(row.place.href, query);
    else if (row.kind === "product") go(`/products/${row.product.slug}`, query);
    else if (row.kind === "recent") {
      setQuery(row.query);
      go(searchHref(row.query), row.query);
    } else go(searchHref(row.query), row.query);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (active >= 0 && rows[active]) choose(rows[active]);
    else go(searchHref(query), query);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) openPanel();
      setActive((a) => (rows.length ? (a + 1) % rows.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (rows.length ? (a <= 0 ? rows.length - 1 : a - 1) : -1));
    } else if (e.key === "Escape") {
      if (open && (query || rows.length)) {
        setOpen(false);
        setActive(-1);
      } else {
        setQuery("");
        onDismiss?.();
      }
    }
  }

  const header = variant === "header";
  const showPanel = open;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  const panel = showPanel ? (
    <div
      id={listId}
      role="listbox"
      aria-label="Search suggestions"
      onMouseDown={(e) => e.preventDefault()}
      className={`z-[60] overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] ${
        header ? "fixed" : "absolute inset-x-0 top-full mt-2"
      }`}
      style={header && box ? { top: box.top, right: box.right, width: box.width } : undefined}
    >
      {!hasQuery ? (
        <div className="p-3">
          {recent.length > 0 && (
          <>
          <div className="flex items-center justify-between px-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-kay-subtle">Recent searches</p>
            <button
              type="button"
              onClick={() => {
                forgetRecentSearches();
                setRecent([]);
              }}
              className="text-[11px] text-kay-subtle underline hover:text-kay-fg"
            >
              Clear
            </button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {rows.map((row, i) =>
              row.kind === "recent" ? (
                <li key={row.query} id={optionId(i)} role="option" aria-selected={active === i}>
                  <button
                    type="button"
                    onClick={() => choose(row)}
                    className={`rounded-full border px-3 py-1.5 text-[12px] text-kay-fg transition-colors ${
                      active === i ? "border-kay-fg bg-kay-surface" : "border-kay-border-light hover:border-kay-border"
                    }`}
                  >
                    {row.query}
                  </button>
                </li>
              ) : null,
            )}
          </ul>
          </>
          )}
          <p className={`px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-kay-subtle ${recent.length ? "mt-4" : ""}`}>
            Popular
          </p>
          <ul className="mt-1.5">
            {rows.map((row, i) =>
              row.kind === "place" ? (
                <li key={row.place.href} id={optionId(i)} role="option" aria-selected={active === i}>
                  <button
                    type="button"
                    onClick={() => choose(row)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-[13px] text-kay-fg transition-colors ${
                      active === i ? "bg-kay-surface" : "hover:bg-kay-surface/70"
                    }`}
                  >
                    {row.place.label}
                    <span className="text-[11px] text-kay-subtle">{row.place.hint}</span>
                  </button>
                </li>
              ) : null,
            )}
          </ul>
        </div>
      ) : (
        <ul className="max-h-[min(70vh,520px)] overflow-y-auto py-1.5">
          {rows.map((row, i) => {
            const isActive = active === i;
            const base = `flex w-full items-center gap-3 px-3.5 py-2 text-left transition-colors ${
              isActive ? "bg-kay-surface" : "hover:bg-kay-surface/70"
            }`;
            if (row.kind === "place") {
              return (
                <li key={`p-${row.place.href}`} id={optionId(i)} role="option" aria-selected={isActive}>
                  <button type="button" className={base} onClick={() => choose(row)} onMouseEnter={() => setActive(i)}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-kay-border-light text-kay-gold">
                      <IconSearch className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-kay-muted">
                        <Highlight text={row.place.label} words={words} />
                      </span>
                      <span className="block text-[11px] text-kay-subtle">{row.place.hint}</span>
                    </span>
                  </button>
                </li>
              );
            }
            if (row.kind === "product") {
              const p = row.product;
              return (
                <li key={p.id} id={optionId(i)} role="option" aria-selected={isActive}>
                  <button type="button" className={base} onClick={() => choose(row)} onMouseEnter={() => setActive(i)}>
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-kay-border-light bg-kay-surface">
                      {p.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-kay-muted">
                        <Highlight text={p.name} words={words} />
                      </span>
                      <span className="block truncate text-[11px] text-kay-subtle">
                        {[p.type && p.type !== "Other" ? p.type : null, p.brand].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12px] font-medium tabular-nums text-kay-fg">{formatNaira(p.price)}</span>
                  </button>
                </li>
              );
            }
            if (row.kind === "all") {
              return (
                <li key="all" id={optionId(i)} role="option" aria-selected={isActive} className="border-t border-kay-border-light">
                  {!index && !failed && (
                    <p className="flex items-center gap-2 px-3.5 pt-2.5 text-[12px] text-kay-subtle">
                      <Spinner className="h-3.5 w-3.5" /> Finding matches…
                    </p>
                  )}
                  {index && productRows === 0 && (
                    <p className="px-3.5 pt-2.5 text-[12px] text-kay-subtle">
                      No close matches yet. Try a brand, a gift type or who it&rsquo;s for.
                    </p>
                  )}
                  <button
                    type="button"
                    className={`${base} justify-between`}
                    onClick={() => choose(row)}
                    onMouseEnter={() => setActive(i)}
                  >
                    <span className="truncate text-[13px] text-kay-fg">
                      See all results for &ldquo;{row.query}&rdquo;
                    </span>
                    <span aria-hidden className="text-kay-subtle">→</span>
                  </button>
                </li>
              );
            }
            return null;
          })}
        </ul>
      )}
    </div>
  ) : null;

  return (
    <div
      className={`relative ${header ? "" : "w-full"}`}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setOpen(false);
        setActive(-1);
        if (header && !query.trim()) onDismiss?.();
      }}
    >
      <form
        ref={formRef}
        role="search"
        onSubmit={onSubmit}
        className={`flex items-center overflow-hidden rounded-full border border-kay-border bg-kay-input-bg focus-within:border-kay-fg ${
          header ? "" : "w-full"
        }`}
      >
        <label htmlFor={id} className="sr-only">
          Search
        </label>
        <input
          ref={inputRef}
          id={id}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          enterKeyHint="search"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onFocus={openPanel}
          onPointerEnter={ensureIndex}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            if (!open) openPanel();
          }}
          onKeyDown={onKeyDown}
          className={
            header
              ? "h-9 w-[min(42vw,11rem)] bg-transparent pl-3.5 pr-1 text-[16px] text-kay-fg outline-none placeholder:text-kay-subtle sm:w-44 sm:text-[12px] lg:w-56 [&::-webkit-search-cancel-button]:hidden"
              : "h-11 min-w-0 flex-1 bg-transparent pl-4 pr-2 text-[16px] text-kay-fg outline-none placeholder:text-kay-subtle sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
          }
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setActive(-1);
              inputRef.current?.focus();
            }}
            className="flex h-8 w-7 shrink-0 items-center justify-center text-kay-subtle hover:text-kay-fg"
          >
            <IconX className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className={`flex shrink-0 items-center justify-center text-kay-fg transition-opacity hover:opacity-55 ${
            header ? "h-9 w-9" : "h-11 w-11"
          }`}
        >
          <IconSearch className="h-4 w-4" />
        </button>
      </form>
      {panel}
    </div>
  );
}
