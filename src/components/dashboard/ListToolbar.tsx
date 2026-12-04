"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { IconChevronDown, IconSearch, IconX } from "@/components/ui/Icons";

export type ToolbarOption = { value: string; label: string; count?: number };

type BaseProps = {
  placeholder?: string;
  sorts?: ToolbarOption[];
  tabs?: ToolbarOption[];
  /** Extra controls (filters, view toggles) shown after the sort. */
  children?: ReactNode;
  /** e.g. "24 orders" — shown under the bar. */
  summary?: ReactNode;
};

type ControlledProps = BaseProps & {
  query: string;
  onQuery: (q: string) => void;
  sort?: string;
  onSort?: (s: string) => void;
  tab?: string;
  onTab?: (t: string) => void;
  pending?: boolean;
};

/** The bar itself. Use UrlListToolbar on server-rendered lists, or drive this one from client state. */
export function ListToolbar({
  placeholder = "Search…",
  sorts,
  tabs,
  children,
  summary,
  query,
  onQuery,
  sort,
  onSort,
  tab,
  onTab,
  pending,
}: ControlledProps) {
  return (
    <div className="mb-4 space-y-3">
      {tabs && tabs.length > 0 && (
        <div className="dashboard-nav-scroll -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist">
          {tabs.map((t) => {
            const active = t.value === tab;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTab?.(t.value)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                  active ? "bg-kay-fg text-kay-bg" : "bg-kay-surface text-kay-muted hover:text-kay-fg"
                }`}
              >
                {t.label}
                {typeof t.count === "number" && (
                  <span className={`text-[11px] ${active ? "text-kay-gold" : "text-kay-subtle"}`}>{t.count}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{placeholder}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kay-subtle">
            {pending ? <Spinner className="h-4 w-4 text-kay-gold" /> : <IconSearch className="h-4 w-4" />}
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-kay-border-light bg-kay-surface-elevated pl-9 pr-9 text-[13px] text-kay-fg outline-none transition-colors placeholder:text-kay-subtle focus:border-kay-gold [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-kay-subtle hover:bg-kay-surface hover:text-kay-fg"
              aria-label="Clear search"
            >
              <IconX className="h-3 w-3" />
            </button>
          )}
        </label>

        {(sorts?.length || children) && (
          <div className="flex flex-wrap items-center gap-2">
            {sorts && sorts.length > 0 && (
              <label className="relative flex-1 sm:flex-none">
                <span className="sr-only">Sort</span>
                <select
                  value={sort}
                  onChange={(e) => onSort?.(e.target.value)}
                  className="h-10 w-full appearance-none rounded-xl border border-kay-border-light bg-kay-surface-elevated pl-3 pr-8 text-[13px] text-kay-fg outline-none focus:border-kay-gold sm:w-auto"
                >
                  {sorts.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-kay-subtle" />
              </label>
            )}
            {children}
          </div>
        )}
      </div>

      {summary && <p className="text-[12px] text-kay-muted">{summary}</p>}
    </div>
  );
}

type UrlProps = BaseProps & {
  /** Extra dropdown filters, each kept in its own query param. The first option means "all". */
  filters?: { param: string; label: string; options: ToolbarOption[] }[];
  defaultSort?: string;
  defaultTab?: string;
  /** Query-string names. */
  queryParam?: string;
  sortParam?: string;
  tabParam?: string;
};

/**
 * Toolbar that keeps search, sort and tab in the URL (?q=&sort=&tab=) so the
 * server page can filter, and the view survives a refresh or a shared link.
 */
export function UrlListToolbar({
  defaultSort,
  defaultTab,
  queryParam = "q",
  sortParam = "sort",
  tabParam = "tab",
  filters,
  children,
  ...rest
}: UrlProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get(queryParam) ?? "");
  const timer = useRef<number | null>(null);

  const sort = params.get(sortParam) ?? defaultSort ?? rest.sorts?.[0]?.value;
  const tab = params.get(tabParam) ?? defaultTab ?? rest.tabs?.[0]?.value;

  function push(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value == null || value === "") next.delete(key);
      else next.set(key, value);
    }
    next.delete("page");
    const qs = next.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function onQuery(value: string) {
    setQuery(value);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => push({ [queryParam]: value.trim() || null }), value ? 300 : 0);
  }

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ListToolbar
      {...rest}
      query={query}
      onQuery={onQuery}
      sort={sort}
      onSort={(s) => push({ [sortParam]: s === (defaultSort ?? rest.sorts?.[0]?.value) ? null : s })}
      tab={tab}
      onTab={(t) => push({ [tabParam]: t === (defaultTab ?? rest.tabs?.[0]?.value) ? null : t })}
      pending={pending}
    >
      {filters?.map((f) => (
        <FilterSelect
          key={f.param}
          label={f.label}
          options={f.options}
          value={params.get(f.param) ?? f.options[0]?.value ?? ""}
          onChange={(v) => push({ [f.param]: v === f.options[0]?.value ? null : v })}
        />
      ))}
      {children}
    </ListToolbar>
  );
}

function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ToolbarOption[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="relative flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded-xl border border-kay-border-light bg-kay-surface-elevated pl-3 pr-8 text-[13px] text-kay-fg outline-none focus:border-kay-gold sm:w-auto"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
            {typeof o.count === "number" ? ` (${o.count})` : ""}
          </option>
        ))}
      </select>
      <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-kay-subtle" />
    </label>
  );
}
