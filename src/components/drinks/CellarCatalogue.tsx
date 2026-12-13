import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/product";
import { formatNaira } from "@/lib/data/home";
import { drinkKindOf, type DrinkKind } from "@/lib/drinks/catalog";
import { ProductCardActions } from "@/components/cart/ProductCardActions";
import { CellarSort } from "@/components/drinks/CellarSort";

type Props = {
  products: Product[];
  shelves: { kind: DrinkKind; count: number }[];
  active: DrinkKind | null;
  sort: string;
  total: number;
};

function DrinkCard({ product }: { product: Product }) {
  const kind = drinkKindOf(product);
  const onSale = product.compare_at_price != null && product.compare_at_price > product.price;
  return (
    <article className="cellar-card group">
      <div className="cellar-card-image">
        <Link href={`/products/${product.slug}`} className="block">
          <Image
            src={product.images[0] ?? "/brand/kay-logo-dark.png"}
            alt={product.name}
            width={480}
            height={600}
            sizes="(min-width: 1024px) 280px, 46vw"
            className="aspect-[4/5] w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05]"
          />
        </Link>
        {!product.in_stock && (
          <span className="absolute left-3 top-3 z-[2] rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[var(--cellar-muted)]">
            Sold out
          </span>
        )}
        <div className="relative z-[3]">
          <ProductCardActions product={product} />
        </div>
      </div>
      <div className="mt-4 px-0.5">
        {kind && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--cellar-gold)]">{kind.label}</p>
        )}
        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-1.5 font-serif text-[17px] leading-snug text-[var(--cellar-ink)] transition-opacity group-hover:opacity-75 sm:text-[19px]">
            {product.name.trim()}
          </h3>
        </Link>
        <p className="mt-2 flex items-baseline gap-2 text-[15px] font-medium tabular-nums text-[var(--cellar-gold-soft)]">
          {formatNaira(product.price)}
          {onSale && (
            <span className="text-[12px] font-normal text-[var(--cellar-subtle)] line-through">
              {formatNaira(product.compare_at_price!)}
            </span>
          )}
        </p>
      </div>
    </article>
  );
}

export function CellarCatalogue({ products, shelves, active, sort, total }: Props) {
  const sortParam = sort !== "featured" ? `&sort=${sort}` : "";
  return (
    <section id="bottles" className="scroll-mt-24 px-5 pb-20 pt-4 sm:px-8 lg:px-10 lg:pb-28">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col gap-5 border-b border-[var(--cellar-line)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif text-[34px] leading-tight tracking-[-0.02em] text-[var(--cellar-ink)] sm:text-[42px]">
              {active ? active.label : "The cellar"}
            </h2>
            <p className="mt-2 text-[14px] text-[var(--cellar-muted)]">
              {products.length} {products.length === 1 ? "bottle" : "bottles"}
              {active ? ` · ${active.blurb}` : ", ready to gift"}
            </p>
          </div>
          <CellarSort value={sort} />
        </div>

        <div className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <Link
            href={`/drinks${sortParam ? `?${sortParam.slice(1)}` : ""}#bottles`}
            scroll={false}
            data-active={!active}
            className="cellar-chip"
          >
            All <span className="tabular-nums opacity-70">{total}</span>
          </Link>
          {shelves.map(({ kind, count }) => (
            <Link
              key={kind.slug}
              href={`/drinks?kind=${kind.slug}${sortParam}#bottles`}
              scroll={false}
              data-active={active?.slug === kind.slug}
              className="cellar-chip"
            >
              {kind.label} <span className="tabular-nums opacity-70">{count}</span>
            </Link>
          ))}
        </div>

        {products.length ? (
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-14">
            {products.map((product) => (
              <DrinkCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-16 max-w-md">
            <p className="font-serif text-[22px] text-[var(--cellar-ink)]">The cellar is being stocked.</p>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--cellar-muted)]">
              Looking for a particular bottle? Our concierge can find it for you.
            </p>
            <Link href="/concierge" className="cellar-btn mt-6">
              Ask the concierge
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
