import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import { saveHomePicksConfig, type HomePicksConfig } from "@/lib/storefront/home-picks";
import { saveSeasonConfig } from "@/lib/storefront/season-server";
import type { SeasonConfig } from "@/lib/season";

/** Save one storefront section: `{ homePicks }` or `{ season }`. */
export async function PUT(request: Request) {
  try {
    const ctx = await requireAdmin();
    const body = (await request.json()) as {
      homePicks?: Partial<HomePicksConfig>;
      season?: Partial<SeasonConfig>;
    };

    if (body.homePicks) {
      const result = await saveHomePicksConfig(body.homePicks, ctx.userId);
      if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
      return Response.json({ homePicks: result.value });
    }

    if (body.season) {
      const result = await saveSeasonConfig(body.season, ctx.userId);
      if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
      return Response.json({ season: result.value });
    }

    return Response.json({ error: "Nothing to save." }, { status: 400 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
