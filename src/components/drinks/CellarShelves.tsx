import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/product";
import type { DrinkKind } from "@/lib/drinks/catalog";

type Props = {
  shelves: { kind: DrinkKind; count: number; cover: Product | null }[];
  active: string | null;
};

/** "Shop by spirit" — one arched alcove per kind of drink. */
export function CellarShelves({ shelves, active }: Props) {
  if (shelves.length < 2) return null;
  return (
    <section className="relative px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1280px]">
        <div className="cellar-rule mx-auto max-w-md text-[11px] font-semibold uppercase tracking-[0.3em]">
          <span>Shop by spirit</span>
        </div>
        <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] sm:gap-5 lg:grid lg:grid-cols-6 lg:overflow-visible lg:pb-0">
          {shelves.map(({ kind, count, cover }) => (
            <Link
              key={kind.slug}
              href={`/drinks?kind=${kind.slug}#bottles`}
              data-active={active === kind.slug}
              className="cellar-shelf-card aspect-[3/5] w-[42vw] max-w-[190px] shrink-0 snap-start lg:w-auto lg:max-w-none"
            >
              {cover?.images[0] && (
                <Image src={cover.images[0]} alt="" fill sizes="(min-width: 1024px) 200px, 42vw" className="object-cover" />
              )}
              <span className="absolute inset-x-0 bottom-0 z-[2] p-4 text-center">
                <span className="block font-serif text-[20px] leading-tight text-[var(--cellar-ink)]">{kind.label}</span>
                <span className="mt-1 block text-[11px] text-[var(--cellar-muted)]">{kind.blurb}</span>
                <span className="mt-2 inline-block rounded-full border border-[var(--cellar-line-strong)] px-2.5 py-0.5 text-[10px] tabular-nums text-[var(--cellar-gold)]">
                  {count} {count === 1 ? "bottle" : "bottles"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
