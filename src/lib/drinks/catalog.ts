import type { Product } from "@/types/product";

/** Product types (catalog-attributes PRODUCT_TYPES) that make a product a drink. */
export const DRINK_TYPES = [
  "Whisky",
  "Cognac",
  "Champagne",
  "Wine",
  "Vodka",
  "Gin",
  "Tequila",
  "Rum",
  "Liqueur",
  "Non-alcoholic",
] as const;

/** The shelves shown on /drinks. A kind only appears once it has bottles. */
export const DRINK_KINDS = [
  { slug: "whisky", label: "Whisky", types: ["Whisky"], blurb: "Single malts & blends" },
  { slug: "cognac", label: "Cognac", types: ["Cognac"], blurb: "VS, VSOP & beyond" },
  { slug: "champagne", label: "Champagne & wine", types: ["Champagne", "Wine"], blurb: "For the toast" },
  { slug: "tequila", label: "Tequila & rum", types: ["Tequila", "Rum"], blurb: "Agave & cane" },
  { slug: "vodka", label: "Vodka", types: ["Vodka"], blurb: "Clean & bright" },
  { slug: "gin", label: "Gin", types: ["Gin"], blurb: "Botanical" },
  { slug: "liqueur", label: "Liqueurs", types: ["Liqueur"], blurb: "Sweet finishes" },
  { slug: "alcohol-free", label: "Alcohol-free", types: ["Non-alcoholic"], blurb: "Everyone's invited" },
] as const;

export type DrinkKind = (typeof DRINK_KINDS)[number];
export type DrinkKindSlug = DrinkKind["slug"];

export const DRINK_SORTS = [
  { value: "featured", label: "Our pick" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "name", label: "Name A–Z" },
] as const;
export type DrinkSort = (typeof DRINK_SORTS)[number]["value"];

export function drinkKindOf(product: Pick<Product, "product_type">): DrinkKind | null {
  const type = (product.product_type ?? "").toLowerCase();
  return DRINK_KINDS.find((k) => k.types.some((t) => t.toLowerCase() === type)) ?? null;
}

export function isDrink(product: Pick<Product, "product_type">): boolean {
  return drinkKindOf(product) !== null;
}
