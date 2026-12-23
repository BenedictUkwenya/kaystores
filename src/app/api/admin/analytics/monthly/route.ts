import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import { getPostHogQueryConfig } from "@/lib/analytics/overview";
import { buildMonthlyReportSheets } from "@/lib/analytics/monthly-report";
import { buildXlsx } from "@/lib/xlsx";

export const runtime = "nodejs";

/** All-time monthly report as an Excel workbook (summary, sources, devices, locations, pages, daily). */
export async function GET() {
  try {
    await requireAdmin();
    const config = getPostHogQueryConfig();
    if (!config) {
      return Response.json({ error: "Analytics is not connected." }, { status: 503 });
    }
    const bytes = await buildXlsx(await buildMonthlyReportSheets(config));
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="kay-monthly-report-${today}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
