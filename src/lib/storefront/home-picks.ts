import type { Product } from "@/types/product";
import { readSiteSetting, writeSiteSetting } from "@/lib/site-settings";
import { getCuratedProducts, getProductsByIds } from "@/lib/products/queries";

/** The "Picked for you" carousel on the home page, edited at /admin/storefront. */
export type HomePicksConfig = {
  title: string;
  subtitle: string;
  /** Hand-picked products, in display order. */
  productIds: string[];
  /** Top up empty slots with a fresh random mix on every visit. */
  fillWithRandom: boolean;
  /** How many slides to show in total. */
  count: number;
  autoplay: boolean;
  viewAllLabel: string;
  viewAllHref: string;
};

export const HOME_PICKS_KEY = "home_picks";
export const HOME_PICKS_MIN = 1;
export const HOME_PICKS_MAX = 16;

export const DEFAULT_HOME_PICKS: HomePicksConfig = {
  title: "Picked for you",
  subtitle: "",
  productIds: [],
  fillWithRandom: true,
  count: 5,
  autoplay: true,
  viewAllLabel: "View all",
  viewAllHref: "/gifts",
};

function clampCount(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULT_HOME_PICKS.count;
  return Math.min(HOME_PICKS_MAX, Math.max(HOME_PICKS_MIN, n));
}

/** Only on-site paths, so a typo can't send shoppers off Kay. */
function safeHref(value: unknown): string {
  const href = String(value ?? "").trim();
  return href.startsWith("/") && !href.startsWith("//") ? href.slice(0, 200) : "/gifts";
}

export function sanitizeHomePicks(input: Partial<HomePicksConfig>): HomePicksConfig {
  const ids = Array.isArray(input.productIds)
    ? [...new Set(input.productIds.map((id) => String(id).trim()).filter(Boolean))]
    : [];
  return {
    title: String(input.title ?? "").trim().slice(0, 80) || DEFAULT_HOME_PICKS.title,
    subtitle: String(input.subtitle ?? "").trim().slice(0, 160),
    productIds: ids.slice(0, HOME_PICKS_MAX),
    fillWithRandom: input.fillWithRandom !== false,
    count: clampCount(input.count),
    autoplay: input.autoplay !== false,
    viewAllLabel:
      String(input.viewAllLabel ?? "").trim().slice(0, 40) || DEFAULT_HOME_PICKS.viewAllLabel,
    viewAllHref: safeHref(input.viewAllHref),
  };
}

export async function getHomePicksConfig(): Promise<HomePicksConfig> {
  return sanitizeHomePicks(await readSiteSetting(HOME_PICKS_KEY, DEFAULT_HOME_PICKS));
}

export async function saveHomePicksConfig(input: Partial<HomePicksConfig>, userId?: string) {
  const value = sanitizeHomePicks(input);
  const result = await writeSiteSetting(HOME_PICKS_KEY, value, userId);
  return result.ok ? { ok: true as const, value } : result;
}

/** Hand-picked products first (in order), then random live products if allowed. */
export async function getHomePicks(): Promise<{ config: HomePicksConfig; products: Product[] }> {
  const config = await getHomePicksConfig();
  const picked = (await getProductsByIds(config.productIds)).slice(0, config.count);

  if (!config.fillWithRandom || picked.length >= config.count) {
    return { config, products: picked };
  }

  const seen = new Set(picked.map((p) => p.id));
  const extra = await getCuratedProducts(config.count + picked.length);
  const products = [...picked];
  for (const product of extra) {
    if (products.length >= config.count) break;
    if (!seen.has(product.id)) {
      seen.add(product.id);
      products.push(product);
    }
  }
  return { config, products };
}
