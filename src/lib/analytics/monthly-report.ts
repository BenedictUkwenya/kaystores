import "server-only";

import {
  hogql,
  monthLabel,
  num,
  paidOrdersByMonth,
  type Config,
} from "@/lib/analytics/overview";
import type { Sheet } from "@/lib/xlsx";

const PV = `event = '$pageview'`;
const MONTH = `toString(toStartOfMonth(timestamp))`;
const CACHE = 3600;

const REF = `coalesce(properties.$referring_domain, '')`;
const UTM = `lower(coalesce(properties.utm_source, ''))`;
/** Group referrers and ad tags into sources people recognise. */
const SOURCE = `multiIf(
  ${UTM} IN ('fb', 'facebook') OR ${REF} LIKE '%facebook.com', 'Facebook',
  ${UTM} IN ('ig', 'instagram') OR ${REF} LIKE '%instagram.com', 'Instagram',
  ${UTM} IN ('tiktok', 'tt') OR ${REF} LIKE '%tiktok.com', 'TikTok',
  ${UTM} IN ('wa', 'whatsapp') OR ${REF} LIKE '%whatsapp.%', 'WhatsApp',
  ${REF} LIKE '%google.%', 'Google',
  ${REF} LIKE '%bing.com' OR ${REF} LIKE '%duckduckgo.com' OR ${REF} LIKE '%yahoo.%', 'Other search',
  ${REF} IN ('', '$direct') OR ${REF} LIKE '%shoponkay.com' OR ${REF} LIKE '%vercel.app', 'Direct / typed in',
  'Other site: ' || ${REF})`;

const FUNNEL = [
  { event: "product_viewed", header: "People who viewed a product" },
  { event: "product_added_to_cart", header: "People who added to bag" },
  { event: "checkout_started", header: "People who started checkout" },
  { event: "order_created", header: "People who placed an order" },
] as const;

/** Keep the top `n` rows per month; rows arrive sorted by month then value. */
function topPerMonth<T extends unknown[]>(rows: T[], n: number): T[] {
  const seen = new Map<string, number>();
  return rows.filter((r) => {
    const m = String(r[0]);
    const count = (seen.get(m) ?? 0) + 1;
    seen.set(m, count);
    return count <= n;
  });
}

const pct = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** Every sheet of the all-time monthly report, newest month first. */
export async function buildMonthlyReportSheets(config: Config): Promise<Sheet[]> {
  const [traffic, totals, funnel, sources, devices, places, pages, daily, paid] = await Promise.all([
    hogql(config, `SELECT ${MONTH} AS m, count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${PV} GROUP BY m ORDER BY m LIMIT 1000`, CACHE),
    hogql(config, `SELECT count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${PV}`, CACHE),
    hogql(config, `SELECT ${MONTH} AS m, event, uniq(distinct_id) FROM events WHERE event IN (${FUNNEL.map((f) => `'${f.event}'`).join(", ")}) GROUP BY m, event LIMIT 10000`, CACHE),
    hogql(config, `SELECT ${MONTH} AS m, ${SOURCE} AS s, uniq(distinct_id) AS u FROM events WHERE ${PV} GROUP BY m, s ORDER BY m DESC, u DESC LIMIT 10000`, CACHE),
    hogql(config, `SELECT ${MONTH} AS m, coalesce(properties.$device_type, 'Unknown') AS d, uniq(distinct_id) AS u FROM events WHERE ${PV} GROUP BY m, d ORDER BY m DESC, u DESC LIMIT 10000`, CACHE),
    hogql(config, `SELECT ${MONTH} AS m, coalesce(properties.$geoip_country_name, 'Unknown') AS c, coalesce(properties.$geoip_city_name, 'Unknown') AS ci, uniq(distinct_id) AS u FROM events WHERE ${PV} GROUP BY m, c, ci ORDER BY m DESC, u DESC LIMIT 10000`, CACHE),
    hogql(config, `SELECT ${MONTH} AS m, properties.$pathname AS p, count() AS v, uniq(distinct_id) FROM events WHERE ${PV} AND p IS NOT NULL GROUP BY m, p ORDER BY m DESC, v DESC LIMIT 10000`, CACHE),
    hogql(config, `SELECT toString(toDate(timestamp)) AS d, count(), uniq(distinct_id), uniq(properties.$session_id) FROM events WHERE ${PV} GROUP BY d ORDER BY d DESC LIMIT 10000`, CACHE),
    paidOrdersByMonth(),
  ]);

  // ---- Summary: one row per month ----
  const months = new Set<string>([
    ...traffic.map((r) => String(r[0]).slice(0, 10)),
    ...paid.keys(),
  ]);
  const trafficBy = new Map(traffic.map((r) => [String(r[0]).slice(0, 10), r]));
  const funnelBy = new Map<string, number>();
  for (const r of funnel) funnelBy.set(`${String(r[0]).slice(0, 10)}|${String(r[1])}`, num(r[2]));

  const ordered = [...months].sort().reverse();
  let paidTotal = 0;
  let revenueTotal = 0;
  // Orders from months with no traffic data (before tracking) would inflate the all-time rate.
  let paidWhileTracked = 0;
  const funnelTotals: number[] = FUNNEL.map(() => 0);
  const summaryRows = ordered.map((m, i) => {
    const t = trafficBy.get(m);
    const views = num(t?.[1]);
    const visitors = num(t?.[2]);
    const visits = num(t?.[3]);
    const p = paid.get(m) ?? { count: 0, revenue: 0 };
    paidTotal += p.count;
    revenueTotal += p.revenue;
    if (visitors > 0) paidWhileTracked += p.count;
    const steps = FUNNEL.map((f, j) => {
      const v = funnelBy.get(`${m}|${f.event}`) ?? 0;
      funnelTotals[j] += v;
      return v;
    });
    const prev = trafficBy.get(ordered[i + 1] ?? "");
    const prevViews = prev ? num(prev[1]) : 0;
    return [
      monthLabel(m),
      views,
      prevViews > 0 ? (views - prevViews) / prevViews : null,
      visitors,
      visits,
      visits > 0 ? views / visits : null,
      ...steps,
      pct(steps[3], steps[2]),
      p.count,
      Math.round(p.revenue),
      p.count > 0 ? Math.round(p.revenue / p.count) : null,
      pct(p.count, visitors),
    ];
  });
  const allViews = num(totals[0]?.[0]);
  const allVisitors = num(totals[0]?.[1]);
  const allVisits = num(totals[0]?.[2]);
  summaryRows.push([
    "All time",
    allViews,
    null,
    allVisitors,
    allVisits,
    allVisits > 0 ? allViews / allVisits : null,
    ...funnelTotals,
    null,
    paidTotal,
    Math.round(revenueTotal),
    paidTotal > 0 ? Math.round(revenueTotal / paidTotal) : null,
    pct(paidWhileTracked, allVisitors),
  ]);

  const summary: Sheet = {
    name: "Summary",
    columns: [
      { header: "Month", width: 12 },
      { header: "Page views", width: 12, format: "int" },
      { header: "Page views vs last month", width: 14, format: "percent" },
      { header: "Visitors (unique people)", width: 14, format: "int" },
      { header: "Visits (sessions)", width: 12, format: "int" },
      { header: "Pages per visit", width: 11, format: "decimal" },
      ...FUNNEL.map((f) => ({ header: f.header, width: 15, format: "int" as const })),
      { header: "Checkout → order rate", width: 14, format: "percent" },
      { header: "Paid shop orders", width: 12, format: "int" },
      { header: "Revenue", width: 14, format: "naira" },
      { header: "Average order value", width: 14, format: "naira" },
      { header: "Visitor → paid order rate", width: 15, format: "percent" },
    ],
    rows: summaryRows,
    boldRow: summaryRows.length - 1,
  };

  const monthCol = { header: "Month", width: 12 };
  const sheets: Sheet[] = [
    summary,
    {
      name: "Traffic sources",
      columns: [monthCol, { header: "Source", width: 30 }, { header: "Visitors", width: 12, format: "int" }],
      rows: sources.map((r) => [monthLabel(String(r[0])), String(r[1]), num(r[2])]),
    },
    {
      name: "Devices",
      columns: [monthCol, { header: "Device", width: 14 }, { header: "Visitors", width: 12, format: "int" }],
      rows: devices.map((r) => [monthLabel(String(r[0])), String(r[1]), num(r[2])]),
    },
    {
      name: "Locations",
      columns: [
        monthCol,
        { header: "Country", width: 20 },
        { header: "City", width: 20 },
        { header: "Visitors", width: 12, format: "int" },
      ],
      rows: topPerMonth(places, 20).map((r) => [monthLabel(String(r[0])), String(r[1]), String(r[2]), num(r[3])]),
    },
    {
      name: "Top pages",
      columns: [
        monthCol,
        { header: "Page", width: 50 },
        { header: "Page views", width: 12, format: "int" },
        { header: "Visitors", width: 12, format: "int" },
      ],
      rows: topPerMonth(pages, 20).map((r) => [monthLabel(String(r[0])), String(r[1]), num(r[2]), num(r[3])]),
    },
    {
      name: "Daily",
      columns: [
        { header: "Date", width: 12 },
        { header: "Page views", width: 12, format: "int" },
        { header: "Visitors", width: 12, format: "int" },
        { header: "Visits", width: 12, format: "int" },
      ],
      rows: daily.map((r) => [String(r[0]), num(r[1]), num(r[2]), num(r[3])]),
    },
    {
      name: "Notes",
      columns: [{ header: "About this report", width: 110 }],
      rows: [
        [`Generated ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} (Lagos time).`],
        ["Traffic figures start when site tracking was switched on; earlier visits were never recorded."],
        ["Visitors are unique people within each month, so the all-time figure is lower than the monthly column added up."],
        ["Visits are browsing sessions; one person can make several visits."],
        ["Shopping steps count unique people who reached each step that month."],
        ["Paid shop orders and revenue come from the orders database (by the month paid, Lagos time). Kitchen and concierge orders are not included. Test orders from before October 2026 are left out."],
        ["Traffic sources: Facebook includes ad links tagged utm_source=fb. 'Direct / typed in' includes WhatsApp and other apps that don't pass a referrer."],
        ["Locations come from visitor IP addresses. Visitors from Ashburn and Boardman (USA) are mostly cloud servers and bots, not shoppers."],
        ["Visitor → paid order rate is paid orders divided by visitors. The all-time rate only counts orders from months with traffic data."],
        ["The current month is still counting."],
      ],
    },
  ];
  return sheets;
}
