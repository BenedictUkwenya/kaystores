import { getProducts } from "@/lib/products/queries";
import { productTerms, type IndexedProduct } from "@/lib/search/catalog";

export const runtime = "nodejs";

/**
 * The whole (gifting) catalogue in a compact form, for instant search
 * suggestions in the browser. Downloaded once per visit, then every keystroke
 * is matched locally, so typing costs no requests at all.
 */
export async function GET() {
  const { products } = await getProducts({ page: 1, pageSize: 5000, sort: "newest" });

  const items: IndexedProduct[] = products.map((p) => ({
    id: p.id,
    name: p.name.trim(),
    slug: p.slug,
    brand: p.brand,
    price: p.price,
    image: p.images[0] ?? null,
    type: p.product_type ?? null,
    category: p.master_category ?? null,
    terms: productTerms(p),
  }));

  return Response.json(
    { v: 1, generatedAt: new Date().toISOString(), products: items },
    {
      headers: {
        // Edge-cached for 5 minutes, then refreshed in the background.
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
      },
    },
  );
}
