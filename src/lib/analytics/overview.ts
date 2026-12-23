import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Reads headline numbers from PostHog's Query API (HogQL) for the admin
 * Analytics page. Server-only: the personal API key must never reach the browser.
 */

export type AnalyticsRange = 7 | 30;

export type AnalyticsOverview = {
  days: AnalyticsRange;
  visitors: number;
  pageviews: number;
  sessions: number;
  daily: { day: string; views: number; visitors: number }[];
  topPages: { path: string; views: number }[];
  referrers: { source: string; visitors: number }[];
  funnel: { label: string; count: number }[];
  paidOrders: number;
  revenue: number;
  errors: number;
  topErrors: { message: string; count: number }[];
};

export type Config = { host: string; projectId: string; apiKey: string };

export function getPostHogQueryConfig(): Config | null {
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    projectId,
    host: (process.env.POSTHOG_API_HOST || "https://us.posthog.com").replace(/\/$/, ""),
  };
}

export async function hogql(
  config: Config,
  query: string,
  revalidateSeconds = 300,
): Promise<unknown[][]> {
  const res = await fetch(
    `${config.host}/api/projects/${encodeURIComponent(config.projectId)}/query/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
      // Keep the admin page quick and PostHog quota-friendly.
      next: { revalidate: revalidateSeconds },
    },
  );
  if (!res.ok) {
    throw new Error(`PostHog query failed (${res.status})`);
  }
  const data = (await res.json()) as { results?: unknown[][] };
  return data.results ?? [];
}

export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const FUNNEL_STEPS: { event: string; label: string }[] = [
  { event: "product_viewed", label: "Viewed a product" },
  { event: "product_added_to_cart", label: "Added to bag" },
  { event: "checkout_started", label: "Started checkout" },
  { event: "order_created", label: "Placed an order" },
];

export async function fetchAnalyticsOverview(
  config: Config,
  days: AnalyticsRange,
): Promise<AnalyticsOverview> {
  const since = `timestamp >= now() - INTERVAL ${days} DAY`;
  const pv = `event = '$pageview' AND ${since}`;
  const stepList = FUNNEL_STEPS.map((s) => `'${s.event}'`).join(", ");

  const [totals, daily, pages, refs, funnel, paid, errs, errTop] = await Promise.all([
    hogql(
      config,
      `SELECT count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${pv}`,
    ),
    hogql(
      config,
      `SELECT toString(toDate(timestamp)) AS d, count(), uniq(distinct_id) FROM events WHERE ${pv} GROUP BY d ORDER BY d`,
    ),
    hogql(
      config,
      `SELECT properties.$pathname AS p, count() AS c FROM events WHERE ${pv} AND p IS NOT NULL GROUP BY p ORDER BY c DESC LIMIT 8`,
    ),
    hogql(
      config,
      `SELECT properties.$referring_domain AS r, uniq(distinct_id) AS c FROM events WHERE ${pv} AND r IS NOT NULL AND r != '' AND r != '$direct' GROUP BY r ORDER BY c DESC LIMIT 6`,
    ),
    hogql(
      config,
      `SELECT event, uniq(distinct_id) FROM events WHERE event IN (${stepList}) AND ${since} GROUP BY event`,
    ),
    hogql(
      config,
      `SELECT count(), sum(toFloat(properties.amount)) FROM events WHERE event = 'payment_confirmed' AND ${since}`,
    ),
    hogql(
      config,
      `SELECT count() FROM events WHERE event = '$exception' AND ${since}`,
    ),
    hogql(
      config,
      `SELECT toString(properties.$exception_values[1]) AS m, count() AS c FROM events WHERE event = '$exception' AND ${since} GROUP BY m ORDER BY c DESC LIMIT 5`,
    ),
  ]);

  const funnelCounts = new Map(funnel.map((r) => [String(r[0]), num(r[1])]));

  return {
    days,
    pageviews: num(totals[0]?.[0]),
    visitors: num(totals[0]?.[1]),
    sessions: num(totals[0]?.[2]),
    daily: daily.map((r) => ({
      day: String(r[0]),
      views: num(r[1]),
      visitors: num(r[2]),
    })),
    topPages: pages.map((r) => ({ path: String(r[0]), views: num(r[1]) })),
    referrers: refs.map((r) => ({ source: String(r[0]), visitors: num(r[1]) })),
    funnel: FUNNEL_STEPS.map((s) => ({
      label: s.label,
      count: funnelCounts.get(s.event) ?? 0,
    })),
    paidOrders: num(paid[0]?.[0]),
    revenue: num(paid[0]?.[1]),
    errors: num(errs[0]?.[0]),
    topErrors: errTop
      .filter((r) => r[0])
      .map((r) => ({ message: String(r[0]).slice(0, 140), count: num(r[1]) })),
  };
}

export type MonthlyRow = {
  /** First day of the month, YYYY-MM-DD. */
  month: string;
  views: number;
  visitors: number;
  sessions: number;
  paidOrders: number;
  revenue: number;
};

export type MonthlyHistory = {
  months: MonthlyRow[];
  /** Whole history; visitors are unique across all months, so not the sum of the column. */
  totals: Omit<MonthlyRow, "month">;
};

/**
 * Paid shop orders and revenue per month (Lagos time), from the orders table:
 * the source of truth for money, unlike analytics events.
 */
/**
 * Real sales start here. Every "paid" order before this was a launch test
 * (none went through Paystack), so analytics leaves them out.
 */
export const REAL_SALES_START = "2026-10-01T00:00:00+01:00";

export async function paidOrdersByMonth(): Promise<Map<string, { count: number; revenue: number }>> {
  const db = createAdminClient();
  const out = new Map<string, { count: number; revenue: number }>();
  if (!db) return out;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("orders")
      .select("paid_at, created_at, pricing")
      .eq("payment_status", "paid")
      .gte("created_at", REAL_SALES_START)
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const when = new Date(String(row.paid_at ?? row.created_at));
      const month = `${when.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }).slice(0, 7)}-01`;
      const total = Number((row.pricing as { grandTotal?: number } | null)?.grandTotal ?? 0);
      const m = out.get(month) ?? { count: 0, revenue: 0 };
      m.count += 1;
      m.revenue += Number.isFinite(total) ? total : 0;
      out.set(month, m);
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

/**
 * Every month with traffic or paid orders, oldest first. Traffic comes from
 * PostHog (cached for an hour); paid orders and revenue from the orders table.
 */
export async function fetchMonthlyHistory(config: Config): Promise<MonthlyHistory> {
  const pv = `event = '$pageview'`;
  const month = `toString(toStartOfMonth(timestamp))`;
  const [views, paid, allViews] = await Promise.all([
    hogql(
      config,
      `SELECT ${month} AS m, count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${pv} GROUP BY m ORDER BY m`,
      3600,
    ),
    paidOrdersByMonth(),
    hogql(
      config,
      `SELECT count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${pv}`,
      3600,
    ),
  ]);

  const byMonth = new Map<string, MonthlyRow>();
  const row = (m: string) => {
    const key = m.slice(0, 10);
    let r = byMonth.get(key);
    if (!r) {
      r = { month: key, views: 0, visitors: 0, sessions: 0, paidOrders: 0, revenue: 0 };
      byMonth.set(key, r);
    }
    return r;
  };
  for (const r of views) {
    const m = row(String(r[0]));
    m.views = num(r[1]);
    m.visitors = num(r[2]);
    m.sessions = num(r[3]);
  }
  let paidTotal = 0;
  let revenueTotal = 0;
  for (const [key, p] of paid) {
    const m = row(key);
    m.paidOrders = p.count;
    m.revenue = p.revenue;
    paidTotal += p.count;
    revenueTotal += p.revenue;
  }

  return {
    months: [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)),
    totals: {
      views: num(allViews[0]?.[0]),
      visitors: num(allViews[0]?.[1]),
      sessions: num(allViews[0]?.[2]),
      paidOrders: paidTotal,
      revenue: revenueTotal,
    },
  };
}

/** "2026-12-01" → "Dec 2026". */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
