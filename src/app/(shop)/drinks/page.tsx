import type { Metadata } from "next";
import type { Product } from "@/types/product";
import { getDrinkProducts } from "@/lib/products/queries";
import { DRINK_KINDS, DRINK_SORTS, drinkKindOf, type DrinkSort } from "@/lib/drinks/catalog";
import { CellarHero } from "@/components/drinks/CellarHero";
import { CellarShelves } from "@/components/drinks/CellarShelves";
import { CellarCatalogue } from "@/components/drinks/CellarCatalogue";
import { CellarGiftBand } from "@/components/drinks/CellarGiftBand";
import "@/components/drinks/cellar.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kay Cellar — Whisky, cognac & champagne gifts",
  description:
    "Rare whiskies, fine cognac and champagne, chosen to be given and delivered with your note. Kay Stores' drinks cellar.",
};

type PageProps = { searchParams: Promise<{ kind?: string; sort?: string }> };

/** In stock first, then the finest (priciest) bottles. */
function featuredOrder(a: Product, b: Product) {
  if (a.in_stock !== b.in_stock) return a.in_stock ? -1 : 1;
  return b.price - a.price;
}

function sortBottles(list: Product[], sort: DrinkSort): Product[] {
  const out = [...list];
  if (sort === "price-asc") return out.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") return out.sort((a, b) => b.price - a.price);
  if (sort === "name") return out.sort((a, b) => a.name.trim().localeCompare(b.name.trim()));
  return out.sort(featuredOrder);
}

/** Three bottles for the hero: the finest, a champagne if there is one, then another kind. */
function pickFeatured(all: Product[]): Product[] {
  const withPhotos = [...all].filter((p) => p.images[0] && p.in_stock).sort(featuredOrder);
  const picks: Product[] = [];
  const take = (p?: Product) => p && !picks.includes(p) && picks.push(p);
  take(withPhotos[0]);
  take(withPhotos.find((p) => drinkKindOf(p)?.slug === "champagne"));
  const usedKinds = () => new Set(picks.map((p) => drinkKindOf(p)?.slug));
  for (const p of withPhotos) {
    if (picks.length >= 3) break;
    if (!usedKinds().has(drinkKindOf(p)?.slug)) take(p);
  }
  for (const p of withPhotos) {
    if (picks.length >= 3) break;
    take(p);
  }
  return picks;
}

export default async function DrinksPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const all = await getDrinkProducts();
  const sort = (DRINK_SORTS.find((s) => s.value === sp.sort)?.value ?? "featured") as DrinkSort;
  const active = DRINK_KINDS.find((k) => k.slug === sp.kind) ?? null;

  const shelves = DRINK_KINDS.map((kind) => {
    const bottles = all.filter((p) => drinkKindOf(p)?.slug === kind.slug).sort(featuredOrder);
    return { kind, count: bottles.length, cover: bottles.find((p) => p.images[0]) ?? null };
  }).filter((s) => s.count > 0);

  const shown = sortBottles(active ? all.filter((p) => drinkKindOf(p)?.slug === active.slug) : all, sort);

  return (
    <div className="cellar">
      <CellarHero featured={pickFeatured(all)} shelves={shelves} total={all.length} />
      <CellarShelves shelves={shelves} active={active?.slug ?? null} />
      <CellarCatalogue products={shown} shelves={shelves} active={active} sort={sort} total={all.length} />
      <CellarGiftBand />
    </div>
  );
}
