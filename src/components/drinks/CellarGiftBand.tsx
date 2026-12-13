import Link from "next/link";

const POINTS = [
  {
    title: "Your words, with the bottle",
    body: "Add a personal note at checkout and we'll send it along with the gift.",
  },
  {
    title: "Timed for the occasion",
    body: "Add the date at checkout to see when it will arrive, and we can email them about it on the day.",
  },
  {
    title: "Keep it a surprise",
    body: "Send anonymously, and let them guess who's raising a glass to them.",
  },
];

/** Why gift a bottle through Kay, plus the responsible-drinking line. */
export function CellarGiftBand() {
  return (
    <section className="relative overflow-hidden border-t border-[var(--cellar-line)] bg-[var(--cellar-bg-2)] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[70%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(200,121,44,0.18),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-[1280px]">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--cellar-gold)]">Sent with love</p>
          <h2 className="mt-4 font-serif text-[34px] leading-tight tracking-[-0.02em] text-[var(--cellar-ink)] sm:text-[44px]">
            Every bottle arrives as a gift.
          </h2>
        </div>
        <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-[var(--cellar-line)] bg-[var(--cellar-line)] sm:grid-cols-3">
          {POINTS.map((point, i) => (
            <div key={point.title} className="bg-[var(--cellar-bg)] p-7 sm:p-8">
              <span className="font-serif text-[28px] text-[var(--cellar-gold)]">0{i + 1}</span>
              <h3 className="mt-4 text-[16px] font-medium text-[var(--cellar-ink)]">{point.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--cellar-muted)]">{point.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-[12px] leading-relaxed text-[var(--cellar-subtle)]">
            Kay sells alcohol only to adults aged 18 and over. Please enjoy responsibly.
          </p>
          <Link href="/concierge" className="cellar-btn-ghost self-start sm:self-auto">
            Can&rsquo;t find a bottle? Ask us
          </Link>
        </div>
      </div>
    </section>
  );
}
