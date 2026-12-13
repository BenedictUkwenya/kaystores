import { SearchIndex } from "@/lib/search/fuzzy";
import {
  SEARCH_PLACES,
  indexedProductFields,
  placeFields,
  type IndexedProduct,
  type SearchPlace,
} from "@/lib/search/catalog";

export type LoadedSearch = {
  products: SearchIndex<IndexedProduct>;
  count: number;
};

const CACHE_KEY = "kay:search-index:v1";
const CACHE_MS = 10 * 60 * 1000;
const RECENT_KEY = "kay:recent-searches";

let loading: Promise<LoadedSearch> | null = null;
let placesIndex: SearchIndex<SearchPlace> | null = null;

/** Sections and pages: built in the browser, no download needed. */
export function getPlacesIndex(): SearchIndex<SearchPlace> {
  placesIndex ??= new SearchIndex(SEARCH_PLACES, placeFields, (p) => p.label);
  return placesIndex;
}

function build(products: IndexedProduct[]): LoadedSearch {
  return {
    products: new SearchIndex(products, indexedProductFields, (p) => p.name),
    count: products.length,
  };
}

/**
 * The catalogue for instant suggestions. Fetched at most once per 10 minutes
 * per tab (kept in sessionStorage), and shared by every search box on the page.
 */
export function loadSearchIndex(): Promise<LoadedSearch> {
  if (loading) return loading;
  loading = (async () => {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as { at: number; products: IndexedProduct[] };
        if (Date.now() - cached.at < CACHE_MS && Array.isArray(cached.products)) {
          return build(cached.products);
        }
      }
    } catch {
      // private mode or bad JSON: just fetch
    }
    const res = await fetch("/api/search/index");
    if (!res.ok) throw new Error(`Search index ${res.status}`);
    const data = (await res.json()) as { products: IndexedProduct[] };
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), products: data.products }));
    } catch {
      // storage full: fine, we still have it in memory
    }
    return build(data.products);
  })();
  // Let a failed load be retried on the next focus.
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

export function readRecentSearches(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function rememberSearch(query: string) {
  const q = query.trim();
  if (q.length < 2) return;
  try {
    const next = [q, ...readRecentSearches().filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function forgetRecentSearches() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
}
