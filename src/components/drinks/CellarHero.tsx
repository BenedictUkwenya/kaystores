import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Product } from "@/types/product";
import { formatNaira } from "@/lib/data/home";
import { drinkKindOf, type DrinkKind } from "@/lib/drinks/catalog";

type Shelf = { kind: DrinkKind; count: number };

type Props = {
  /** Up to three bottles for the alcoves; the first is the centrepiece. */
  featured: Product[];
  shelves: Shelf[];
  total: number;
};

const MOTES = [
  { x: "8%", s: "3px", t: "15s", delay: "0s", drift: "40px" },
  { x: "18%", s: "2px", t: "12s", delay: "3s", drift: "-20px" },
  { x: "27%", s: "4px", t: "17s", delay: "6s", drift: "30px" },
  { x: "39%", s: "2px", t: "13s", delay: "1.5s", drift: "-35px" },
  { x: "52%", s: "3px", t: "16s", delay: "8s", drift: "25px" },
  { x: "61%", s: "2px", t: "11s", delay: "4.5s", drift: "-15px" },
  { x: "70%", s: "4px", t: "18s", delay: "2s", drift: "45px" },
  { x: "79%", s: "3px", t: "14s", delay: "9s", drift: "-30px" },
  { x: "88%", s: "2px", t: "12s", delay: "5.5s", drift: "20px" },
  { x: "95%", s: "3px", t: "16s", delay: "11s", drift: "-25px" },
];

const BUBBLES = [
  { x: "22%", s: "4px", t: "4.5s", delay: "0s" },
  { x: "34%", s: "3px", t: "5.5s", delay: "1.2s" },
  { x: "47%", s: "5px", t: "4s", delay: "2.1s" },
  { x: "58%", s: "3px", t: "6s", delay: "0.6s" },
  { x: "66%", s: "4px", t: "5s", delay: "3s" },
  { x: "76%", s: "2px", t: "4.2s", delay: "1.8s" },
  { x: "41%", s: "2px", t: "5.8s", delay: "3.6s" },
];

function Arch({
  product,
  className,
  delay,
  bubbles,
  priority,
}: {
  product: Product;
  className: string;
  delay: number;
  bubbles?: boolean;
  priority?: boolean;
}) {
  const kind = drinkKindOf(product);
  const fizz = bubbles ?? kind?.slug === "champagne";
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`cellar-arch block shrink-0 ${className}`}
      style={{ "--d": `${delay}ms` } as CSSProperties}
      aria-label={`${product.name}, ${formatNaira(product.price)}`}
    >
      <Image
        src={product.images[0]}
        alt=""
        fill
        priority={priority}
        sizes="(min-width: 1024px) 260px, 34vw"
        className="object-cover"
      />
      {fizz && (
        <span className="cellar-bubbles" aria-hidden>
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              style={{ "--x": b.x, "--s": b.s, "--t": b.t, "--delay": b.delay } as CSSProperties}
            />
          ))}
        </span>
      )}
      <span className="cellar-arch-label">
        {kind && (
          <span className="block text-[9px] font-semibold uppercase tracking-[0.24em] text-[var(--cellar-gold)] sm:text-[10px]">
            {kind.label}
          </span>
        )}
        <span className="mt-1 block truncate font-serif text-[12px] text-[var(--cellar-ink)] sm:text-[15px]">
          {product.name.trim()}
        </span>
      </span>
    </Link>
  );
}

export function CellarHero({ featured, shelves, total }: Props) {
  // Finest bottle in the middle; the champagne (if any) to its left.
  const [centre, left, right] = featured;

  return (
    <section className="cellar-hero">
      <div className="cellar-motes" aria-hidden>
        {MOTES.map((m, i) => (
          <span
            key={i}
            style={
              { "--x": m.x, "--s": m.s, "--t": m.t, "--delay": m.delay, "--drift": m.drift } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto grid max-w-[1280px] items-center gap-12 px-5 pb-16 pt-14 sm:px-8 lg:min-h-[min(88vh,760px)] lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:px-10 lg:py-20">
        <div>
          <p
            className="cellar-rise flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.32em] text-[var(--cellar-gold)]"
            style={{ "--d": "80ms" } as CSSProperties}
          >
            <span className="h-px w-8 bg-[var(--cellar-gold)]" aria-hidden />
            Kay Cellar
          </p>

          <h1
            className="cellar-rise cellar-title mt-6 max-w-[11ch] font-serif text-[48px] text-[var(--cellar-ink)] sm:text-[64px] lg:text-[78px]"
            style={{ "--d": "200ms" } as CSSProperties}
          >
            Pour something <em>unforgettable.</em>
          </h1>

          <p
            className="cellar-rise mt-6 max-w-[34rem] text-[15px] leading-relaxed text-[var(--cellar-muted)] sm:text-[17px]"
            style={{ "--d": "340ms" } as CSSProperties}
          >
            Rare whiskies, fine cognac and champagne worth the toast. Every bottle
            is chosen to be given, sent with your note and delivered to their door.
          </p>

          <div
            className="cellar-rise mt-9 flex flex-wrap gap-3"
            style={{ "--d": "460ms" } as CSSProperties}
          >
            <a href="#bottles" className="cellar-btn">
              Explore the cellar
              <span aria-hidden>→</span>
            </a>
            <Link href="/concierge" className="cellar-btn-ghost">
              Help me choose
            </Link>
          </div>

          {shelves.length > 0 && (
            <nav
              aria-label="Drinks by kind"
              className="cellar-rise mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-[var(--cellar-line)] pt-6"
              style={{ "--d": "600ms" } as CSSProperties}
            >
              {shelves.map(({ kind, count }) => (
                <Link
                  key={kind.slug}
                  href={`/drinks?kind=${kind.slug}#bottles`}
                  className="group text-[13px] text-[var(--cellar-muted)] transition-colors hover:text-[var(--cellar-ink)]"
                >
                  <span className="font-medium text-[var(--cellar-ink)] group-hover:underline group-hover:decoration-[var(--cellar-gold)] group-hover:underline-offset-4">
                    {kind.label}
                  </span>
                  <span className="ml-1.5 tabular-nums text-[var(--cellar-subtle)]">{count}</span>
                </Link>
              ))}
              <span className="text-[13px] text-[var(--cellar-subtle)]">
                {total} bottles in all
              </span>
            </nav>
          )}
        </div>

        {centre && (
          <div className="cellar-arches">
            {left && (
              <Arch
                product={left}
                delay={520}
                className="h-[230px] w-[27vw] max-w-[150px] sm:h-[320px] sm:max-w-[190px] lg:h-[380px] lg:w-[190px]"
              />
            )}
            <Arch
              product={centre}
              delay={340}
              priority
              className="h-[300px] w-[36vw] max-w-[200px] sm:h-[420px] sm:max-w-[250px] lg:h-[520px] lg:w-[260px]"
            />
            {right && (
              <Arch
                product={right}
                delay={680}
                className="h-[230px] w-[27vw] max-w-[150px] sm:h-[320px] sm:max-w-[190px] lg:h-[380px] lg:w-[190px]"
              />
            )}
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-6 left-1/2 h-12 w-[110%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(232,160,80,0.35),transparent_70%)] blur-md"
            />
          </div>
        )}
      </div>
    </section>
  );
}
