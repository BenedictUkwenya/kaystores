import Link from "next/link";
import { IconLock } from "@/components/ui/Icons";

/** Homepage advert for Kay After Dark: a candlelit banner that points to the 18+ edit. */
export function AfterDarkPromo() {
  return (
    <section className="bg-kay-bg px-4 py-3 lg:px-10" aria-label="Kay After Dark">
      <Link
        href="/after-dark"
        className="group relative mx-auto flex max-w-[1280px] flex-col gap-4 overflow-hidden rounded-xl border border-[#e8a24a]/30 px-6 py-6 transition-colors hover:border-[#e8a24a]/70 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7"
        style={{
          background:
            "radial-gradient(ellipse 35% 90% at 12% 60%, rgba(232,162,74,0.28), transparent 70%), radial-gradient(ellipse 30% 80% at 92% 40%, rgba(232,162,74,0.22), transparent 70%), linear-gradient(120deg, #0b0806, #1a100a)",
          boxShadow: "var(--kay-card-shadow)",
        }}
      >
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8a24a]">
            <IconLock className="h-3 w-3" />
            Kay After Dark · 18+
          </p>
          <p className="mt-2 font-serif text-[22px] leading-tight text-[#f6ead8] sm:text-[28px]">
            Want spicier gifts for your partner?
          </p>
          <p className="mt-1.5 text-[14px] text-[#f6ead8]/75">
            You get it. Perfumes, silks and sensual gifts, packed discreetly.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center justify-center self-start rounded-full bg-[#e8a24a] px-5 py-2.5 text-[13px] font-semibold text-[#1a100a] transition-transform group-hover:translate-x-0.5 sm:self-center">
          Visit After Dark →
        </span>
      </Link>
    </section>
  );
}
