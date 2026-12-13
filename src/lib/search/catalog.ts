import type { SearchField } from "@/lib/search/fuzzy";
import { COLLECTIONS, OCCASIONS, RECIPIENTS } from "@/lib/shop/taxonomy";
import { DRINK_KINDS } from "@/lib/drinks/catalog";
import { TABLE_CATEGORIES } from "@/lib/table/catalog";

/** The product fields search reads. Works for full products and the compact index. */
export type SearchableProduct = {
  name: string;
  brand?: string | null;
  product_type?: string | null;
  master_category?: string | null;
  color?: string | null;
  tags?: string[] | null;
  search_keywords?: string[] | null;
  occasions?: string[] | null;
  recipients?: string[] | null;
  collections?: string[] | null;
  description?: string | null;
};

const COLLECTION_WORDS: Record<string, string> = {
  table: "kay kitchen edible food",
  luxury: "luxury premium",
  corporate: "corporate office client",
};

/** Extra words a product should be found by (everything but name/brand/type/description). */
export function productTerms(p: SearchableProduct): string {
  return [
    p.color,
    ...(p.tags ?? []),
    ...(p.search_keywords ?? []),
    ...(p.occasions ?? []),
    ...(p.recipients ?? []),
    ...(p.collections ?? []).map((c) => COLLECTION_WORDS[c] ?? c),
  ]
    .filter(Boolean)
    .join(" ");
}

export function productFields(p: SearchableProduct, terms = productTerms(p)): SearchField[] {
  return [
    { text: p.name, weight: 3 },
    { text: p.brand, weight: 2 },
    { text: p.product_type, weight: 2 },
    { text: p.master_category, weight: 1.5 },
    { text: terms, weight: 1 },
    { text: p.description, weight: 0.5 },
  ];
}

/** Sections and pages that suggestions can jump straight to. */
export type SearchPlace = { label: string; href: string; hint: string; terms: string };

export const SEARCH_PLACES: SearchPlace[] = [
  { label: "Kay Cellar", href: "/drinks", hint: "Drinks", terms: "drinks alcohol spirits bottle cellar liquor" },
  ...DRINK_KINDS.map((k) => ({
    label: k.label,
    href: `/drinks?kind=${k.slug}#bottles`,
    hint: "Kay Cellar",
    terms: `${k.types.join(" ")} ${k.blurb} drinks`,
  })),
  { label: "Kay's Kitchen", href: "/table", hint: "Cakes & treats", terms: "kitchen food edible cake bakery" },
  ...TABLE_CATEGORIES.map((c) => ({
    label: c.label,
    href: `/table?tag=${c.tag}`,
    hint: "Kay's Kitchen",
    terms: `${c.tag} ${c.blurb}`,
  })),
  { label: "Custom cake", href: "/table/request", hint: "Kay's Kitchen", terms: "custom cake order bespoke baker" },
  ...OCCASIONS.map((o) => ({
    label: `${o.label} gifts`,
    href: `/gifts/occasion/${o.slug}`,
    hint: "Occasion",
    terms: o.slug.replace(/-/g, " "),
  })),
  ...RECIPIENTS.map((r) => ({
    label: `Gifts ${r.label.toLowerCase()}`,
    href: `/gifts/recipient/${r.slug}`,
    hint: "Recipient",
    terms: r.slug.replace(/-/g, " "),
  })),
  ...COLLECTIONS.filter((c) => c.slug !== "table").map((c) => ({
    label: c.label,
    href: c.href,
    hint: "Collection",
    terms: c.slug,
  })),
  { label: "Gift concierge", href: "/concierge", hint: "Help me choose", terms: "concierge help find request source" },
  { label: "Track an order", href: "/track-order", hint: "Orders", terms: "track order delivery status where" },
];

export function placeFields(p: SearchPlace): SearchField[] {
  return [
    { text: p.label, weight: 3 },
    { text: p.terms, weight: 1.5 },
  ];
}

/** One row of the compact catalogue the browser downloads for suggestions. */
export type IndexedProduct = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  image: string | null;
  type: string | null;
  category: string | null;
  terms: string;
};

export function indexedProductFields(p: IndexedProduct): SearchField[] {
  return [
    { text: p.name, weight: 3 },
    { text: p.brand, weight: 2 },
    { text: p.type, weight: 2 },
    { text: p.category, weight: 1.5 },
    { text: p.terms, weight: 1 },
  ];
}
