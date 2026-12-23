import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import { listPickupPoints, savePickupPoints } from "@/lib/shipping/pickup-points-store";
import type { PickupPoint } from "@/lib/shipping/pickup-points";

export async function GET() {
  try {
    await requireAdmin();
    return Response.json({ points: await listPickupPoints() });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

/** Replaces the whole list of drop locations. */
export async function PUT(request: Request) {
  try {
    const ctx = await requireAdmin();
    const body = (await request.json().catch(() => ({}))) as { points?: unknown };
    if (!Array.isArray(body.points)) {
      return Response.json({ error: "Send a list of drop locations." }, { status: 400 });
    }
    if (body.points.length > 200) {
      return Response.json({ error: "Keep it to 200 drop locations." }, { status: 400 });
    }
    const result = await savePickupPoints(body.points as Partial<PickupPoint>[], ctx.userId);
    if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
    return Response.json({ points: result.points });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
