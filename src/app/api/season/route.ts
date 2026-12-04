import { getSeasonConfig } from "@/lib/storefront/season-server";

/** Public: the seasonal theme switch, so every page can decorate (or not) without a deploy. */
export async function GET() {
  const config = await getSeasonConfig();
  return Response.json(
    { config },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
