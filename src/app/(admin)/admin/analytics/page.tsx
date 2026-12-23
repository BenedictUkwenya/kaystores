import Link from "next/link";
import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  fetchAnalyticsOverview,
  fetchMonthlyHistory,
  getPostHogQueryConfig,
  monthLabel,
  type AnalyticsOverview,
  type AnalyticsRange,
  type MonthlyHistory,
} from "@/lib/analytics/overview";
import { formatNaira } from "@/lib/data/home";

/** Optional override, e.g. https://us.posthog.com/project/663423 — pins links to one project. */
const POSTHOG_BASE = (
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_URL || "https://us.posthog.com"
).replace(/\/$/, "");

const DEEP_LINKS = [
  { path: "/replay/recent", label: "Session replays" },
  { path: "/insights", label: "Funnel builder" },
  { path: "/error_tracking", label: "All errors" },
  { path: "/activity/explore", label: "Live events" },
] as const;

type Props = { searchParams: Promise<{ days?: string }> };

const nf = new Intl.NumberFormat("en-NG");

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-kay-border bg-kay-surface-elevated p-4">
      <p className="text-[11px] uppercase tracking-wider text-kay-subtle">{label}</p>
      <p className="mt-1 font-serif text-[26px] leading-tight text-kay-fg">{value}</p>
      {hint && <p className="mt-0.5 text-[12px] text-kay-muted">{hint}</p>}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-kay-border bg-kay-surface-elevated p-5">
      <h2 className="text-[13px] font-medium uppercase tracking-wider text-kay-muted">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty() {
  return <p className="text-[13px] text-kay-muted">No data yet for this period.</p>;
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="text-[13px]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-kay-fg">{r.label}</span>
            <span className="shrink-0 tabular-nums text-kay-muted">{nf.format(r.value)}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-kay-surface">
            <div
              className="h-1.5 rounded-full bg-kay-gold"
              style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DailyChart({ daily }: { daily: AnalyticsOverview["daily"] }) {
  if (!daily.length) return <Empty />;
  const max = Math.max(1, ...daily.map((d) => d.views));
  return (
    <div>
      <div className="flex h-36 items-end gap-1" role="img" aria-label="Page views per day">
        {daily.map((d) => (
          <div
            key={d.day}
            className="flex-1 rounded-t bg-kay-gold/80"
            style={{ height: `${Math.max(3, (d.views / max) * 100)}%` }}
            title={`${d.day}: ${d.views} views, ${d.visitors} visitors`}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-kay-subtle">
        <span>{daily[0].day}</span>
        <span>{daily[daily.length - 1].day}</span>
      </div>
    </div>
  );
}

function Change({ now, before }: { now: number; before: number | undefined }) {
  if (before == null) return <span className="text-kay-subtle">—</span>;
  if (before === 0) return <span className="text-kay-subtle">{now > 0 ? "new" : "—"}</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const tone = pct > 0 ? "text-emerald-600" : pct < 0 ? "text-red-600" : "text-kay-subtle";
  return (
    <span className={tone}>
      {pct > 0 ? "+" : ""}
      {pct}%
    </span>
  );
}

function MonthlyPanel({ history }: { history: MonthlyHistory }) {
  const { months, totals } = history;
  if (!months.length) return <Empty />;
  const max = Math.max(1, ...months.map((m) => m.views));
  const newestFirst = [...months].reverse();
  return (
    <div className="space-y-5">
      <div className="flex h-32 items-end gap-1.5" role="img" aria-label="Page views per month">
        {months.map((m) => (
          <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t bg-kay-gold/80"
              style={{ height: `${Math.max(3, (m.views / max) * 100)}%` }}
              title={`${monthLabel(m.month)}: ${nf.format(m.views)} page views`}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-kay-subtle">
        <span>{monthLabel(months[0].month)}</span>
        <span>{monthLabel(months[months.length - 1].month)}</span>
      </div>

      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead>
            <tr className="border-b border-kay-border text-left text-[11px] uppercase tracking-wider text-kay-subtle">
              <th className="py-2 pr-3 font-medium">Month</th>
              <th className="py-2 pr-3 text-right font-medium">Page views</th>
              <th className="py-2 pr-3 text-right font-medium">vs last month</th>
              <th className="py-2 pr-3 text-right font-medium">Visitors</th>
              <th className="py-2 pr-3 text-right font-medium">Visits</th>
              <th className="py-2 pr-3 text-right font-medium">Paid shop orders</th>
              <th className="py-2 text-right font-medium">Revenue</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {newestFirst.map((m, i) => (
              <tr key={m.month} className="border-b border-kay-border-light">
                <td className="py-2 pr-3 text-kay-fg">{monthLabel(m.month)}</td>
                <td className="py-2 pr-3 text-right text-kay-fg">{nf.format(m.views)}</td>
                <td className="py-2 pr-3 text-right">
                  <Change now={m.views} before={newestFirst[i + 1]?.views} />
                </td>
                <td className="py-2 pr-3 text-right text-kay-muted">{nf.format(m.visitors)}</td>
                <td className="py-2 pr-3 text-right text-kay-muted">{nf.format(m.sessions)}</td>
                <td className="py-2 pr-3 text-right text-kay-muted">{nf.format(m.paidOrders)}</td>
                <td className="py-2 text-right text-kay-muted">
                  {m.revenue > 0 ? formatNaira(Math.round(m.revenue)) : "—"}
                </td>
              </tr>
            ))}
            <tr className="font-medium">
              <td className="py-2 pr-3 text-kay-fg">All time</td>
              <td className="py-2 pr-3 text-right text-kay-fg">{nf.format(totals.views)}</td>
              <td className="py-2 pr-3" />
              <td className="py-2 pr-3 text-right text-kay-fg">{nf.format(totals.visitors)}</td>
              <td className="py-2 pr-3 text-right text-kay-fg">{nf.format(totals.sessions)}</td>
              <td className="py-2 pr-3 text-right text-kay-fg">{nf.format(totals.paidOrders)}</td>
              <td className="py-2 text-right text-kay-fg">
                {totals.revenue > 0 ? formatNaira(Math.round(totals.revenue)) : "—"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-kay-subtle">
          Since tracking began ({monthLabel(months[0].month)}). Visitors are unique people in that month, so the
          all-time figure is lower than the column added up. Paid orders and revenue are shop
          orders from the orders database. The current month is still counting.
        </p>
        <a
          href="/api/admin/analytics/monthly"
          className="rounded-full border border-kay-border bg-kay-surface px-3.5 py-1.5 text-[12px] font-medium text-kay-fg hover:border-kay-gold"
        >
          Download Excel report
        </a>
      </div>
    </div>
  );
}

export default async function AdminAnalyticsPage({ searchParams }: Props) {
  await requireAdmin();
  const { days: daysParam } = await searchParams;
  const days: AnalyticsRange = daysParam === "30" ? 30 : 7;

  const config = getPostHogQueryConfig();
  let data: AnalyticsOverview | null = null;
  let monthly: MonthlyHistory | null = null;
  let failed = false;
  if (config) {
    const [overview, history] = await Promise.allSettled([
      fetchAnalyticsOverview(config, days),
      fetchMonthlyHistory(config),
    ]);
    if (overview.status === "fulfilled") data = overview.value;
    else {
      console.error("[admin/analytics]", overview.reason);
      failed = true;
    }
    if (history.status === "fulfilled") monthly = history.value;
    else console.error("[admin/analytics monthly]", history.reason);
  }

  const funnelTop = data?.funnel[0]?.count ?? 0;

  return (
    <DashboardLayout
      title="Analytics"
      description="Updated every few minutes."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {([7, 30] as const).map((d) => (
            <Link
              key={d}
              href={`/admin/analytics?days=${d}`}
              className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium ${
                days === d
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-kay-border bg-kay-surface-elevated text-kay-muted hover:text-kay-fg"
              }`}
            >
              Last {d} days
            </Link>
          ))}
        </div>

        {!config && (
          <Panel title="Not connected yet">
            <p className="text-[13px] leading-relaxed text-kay-muted">
              Analytics numbers appear here once <code>POSTHOG_PERSONAL_API_KEY</code>{" "}
              and <code>POSTHOG_PROJECT_ID</code> are set on the server.
            </p>
          </Panel>
        )}

        {failed && (
          <Panel title="Couldn't load analytics">
            <p className="text-[13px] leading-relaxed text-kay-muted">
              PostHog didn&apos;t respond. Try again in a minute — if it keeps
              happening, check the API key and project id.
            </p>
          </Panel>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Visitors" value={nf.format(data.visitors)} hint="unique people" />
              <Stat label="Page views" value={nf.format(data.pageviews)} />
              <Stat label="Sessions" value={nf.format(data.sessions)} hint="visits" />
              <Stat
                label="Paid orders"
                value={nf.format(data.paidOrders)}
                hint={data.revenue > 0 ? formatNaira(Math.round(data.revenue)) : undefined}
              />
            </div>

            <Panel title="Page views per day">
              <DailyChart daily={data.daily} />
            </Panel>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Shopping funnel">
                {funnelTop === 0 ? (
                  <Empty />
                ) : (
                  <>
                    <Bars
                      rows={data.funnel.map((s) => ({
                        label: `${s.label} · ${Math.round((s.count / funnelTop) * 100)}%`,
                        value: s.count,
                      }))}
                    />
                    <p className="mt-4 text-[12px] text-kay-subtle">
                      Unique visitors who reached each step. Percentages are
                      relative to people who viewed a product.
                    </p>
                  </>
                )}
              </Panel>

              <Panel title="Where visitors come from">
                {data.referrers.length ? (
                  <Bars
                    rows={data.referrers.map((r) => ({ label: r.source, value: r.visitors }))}
                  />
                ) : (
                  <Empty />
                )}
              </Panel>

              <Panel title="Top pages">
                {data.topPages.length ? (
                  <Bars rows={data.topPages.map((p) => ({ label: p.path, value: p.views }))} />
                ) : (
                  <Empty />
                )}
              </Panel>

              <Panel title={`Errors · ${nf.format(data.errors)}`}>
                {data.topErrors.length ? (
                  <ul className="space-y-2 text-[13px]">
                    {data.topErrors.map((e) => (
                      <li key={e.message} className="flex justify-between gap-3">
                        <span className="min-w-0 break-words text-kay-fg">{e.message}</span>
                        <span className="shrink-0 tabular-nums text-kay-muted">
                          {nf.format(e.count)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-kay-muted">No errors recorded.</p>
                )}
              </Panel>
            </div>
          </>
        )}

        {monthly && (
          <Panel title="Month by month · all time">
            <MonthlyPanel history={monthly} />
          </Panel>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-kay-border pt-4 text-[12px]">
          <span className="text-kay-subtle">Deeper dive in PostHog (needs a PostHog login):</span>
          {DEEP_LINKS.map((l) => (
            <a
              key={l.path}
              href={`${POSTHOG_BASE}${l.path}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-kay-border-light bg-kay-surface-elevated px-3 py-1 text-kay-fg hover:border-kay-gold"
            >
              {l.label} ↗
            </a>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
