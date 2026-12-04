import type { Product } from "@/types/product";
import { getProducts } from "@/lib/products/queries";
import type { TreeShelf } from "@/components/christmas/UnderTheTree";

const SHELF_SIZE = 8;

/** Advent doors: one product per day, stable for the whole season (seeded by year). */
export async function getAdventProducts(year: number): Promise<Product[]> {
  const { products } = await getProducts({
    sort: "random",
    seed: `kay-advent-${year}`,
    pageSize: 24,
  });
  return products;
}

/** "Under the tree" budget shelves. Fresh mix per visit; empty shelves are hidden. */
export async function getTreeShelves(): Promise<TreeShelf[]> {
  const shelves = [
    {
      key: "stocking",
      label: "Stocking fillers",
      hint: "Under ₦50k",
      filters: { maxPrice: 50_000 },
      href: "/gifts?maxPrice=50000",
    },
    {
      key: "tree",
      label: "Under the tree",
      hint: "₦50k to ₦250k",
      filters: { minPrice: 50_000, maxPrice: 250_000 },
      href: "/gifts?minPrice=50000&maxPrice=250000",
    },
    {
      key: "reveal",
      label: "The big reveal",
      hint: "₦250k and up",
      filters: { minPrice: 250_000 },
      href: "/gifts?minPrice=250000",
    },
  ];

  const results = await Promise.all(
    shelves.map((shelf) =>
      getProducts({ sort: "random", pageSize: SHELF_SIZE, filters: shelf.filters })
        .then((r) => r.products)
        .catch(() => [] as Product[]),
    ),
  );

  return shelves.map((shelf, i) => ({
    key: shelf.key,
    label: shelf.label,
    hint: shelf.hint,
    href: shelf.href,
    products: results[i] ?? [],
  }));
}
