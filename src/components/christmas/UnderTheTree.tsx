"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/product";
import { ProductCard } from "@/components/shop/ProductCard";
import { IconArrowRight } from "@/components/ui/Icons";

export type TreeShelf = {
  key: string;
  label: string;
  hint: string;
  href: string;
  products: Product[];
};

/** Christmas gift guide by budget: stocking fillers, under the tree, the big reveal. */
export function UnderTheTree({ shelves }: { shelves: TreeShelf[] }) {
  const available = shelves.filter((s) => s.products.length > 0);
  const [active, setActive] = useState(available[0]?.key ?? "");
  if (available.length === 0) return null;
  const shelf = available.find((s) => s.key === active) ?? available[0]!;

  return (
    <section id="under-the-tree" className="kay-tree scroll-mt-24 px-4 py-16 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1280px]">
        <div className="text-center">
          <p className="kay-xmas-eyebrow justify-center">
            <span className="kay-xmas-eyebrow-star" aria-hidden>
              ✦
            </span>
            The Christmas gift guide
          </p>
          <h2 className="mt-3 font-serif text-[32px] leading-tight text-kay-fg sm:text-[40px]">
            Under the tree
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Gifts by budget"
          className="mx-auto mt-8 flex max-w-full flex-wrap justify-center gap-2"
        >
          {available.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={s.key === shelf.key}
              onClick={() => setActive(s.key)}
              className={`kay-tree-tab${s.key === shelf.key ? " is-active" : ""}`}
            >
              <span className="kay-tree-tab-label">{s.label}</span>
              <span className="kay-tree-tab-hint">{s.hint}</span>
            </button>
          ))}
        </div>

        <div key={shelf.key} role="tabpanel" className="kay-tree-grid mt-10">
          {shelf.products.map((product, i) => (
            <div key={product.id} className="kay-tree-item" style={{ animationDelay: `${i * 60}ms` }}>
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href={shelf.href}
            className="inline-flex items-center gap-2 text-[14px] font-medium text-kay-fg underline-offset-4 hover:underline"
          >
            See every gift {shelf.hint.toLowerCase()}
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
