import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import {
  fetchMonthlyHistory,
  getPostHogQueryConfig,
  monthLabel,
} from "@/lib/analytics/overview";

/** All-time monthly traffic as a CSV, for analysis in Excel or Google Sheets. */
export async function GET() {
  try {
    await requireAdmin();
    const config = getPostHogQueryConfig();
    if (!config) {
      return Response.json({ error: "Analytics is not connected." }, { status: 503 });
    }
    const { months, totals } = await fetchMonthlyHistory(config);
    const lines = [
      "Month,Page views,Visitors,Visits (sessions),Paid orders,Revenue (NGN)",
      ...months.map((m) =>
        [monthLabel(m.month), m.views, m.visitors, m.sessions, m.paidOrders, Math.round(m.revenue)].join(","),
      ),
      ["All time", totals.views, totals.visitors, totals.sessions, totals.paidOrders, Math.round(totals.revenue)].join(","),
    ];
    const today = new Date().toISOString().slice(0, 10);
    return new Response(lines.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kay-monthly-traffic-${today}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
