import Link from "next/link";

/** The way into Kay Cellar: a small candlelit card beside the Kitchen one. */
export function DrinksEntry({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/drinks"
      className={`group relative flex items-center justify-between gap-4 overflow-hidden rounded-xl border border-[#d4ae6e]/30 px-5 py-4 transition-colors hover:border-[#d4ae6e]/70 ${className}`}
      style={{
        background:
          "radial-gradient(ellipse 60% 120% at 85% 50%, rgba(200,121,44,0.35), transparent 70%), linear-gradient(120deg, #120c08, #1f150d)",
        boxShadow: "var(--kay-card-shadow)",
      }}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4ae6e]">Kay Cellar</p>
        <p className="mt-1 truncate font-serif text-[18px] leading-tight text-[#f4ead9] sm:text-[20px]">
          Whisky, cognac &amp; champagne
        </p>
      </div>
      <span className="shrink-0 text-[13px] font-medium text-[#f4ead9]">
        See drinks
        <span className="ml-1 text-[#d4ae6e] transition-transform group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  );
}
