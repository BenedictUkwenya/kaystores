import Link from "next/link";

type Props = {
  pathname: string;
  searchParams: Record<string, string | string[] | undefined>;
  page: number;
  pageSize: number;
  total: number;
};

function hrefFor(pathname: string, sp: Props["searchParams"], page: number) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (key === "page" || value == null) continue;
    next.set(key, Array.isArray(value) ? value[0] : value);
  }
  if (page > 1) next.set("page", String(page));
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** "1–50 of 230" with previous / next links. Keeps the other query params. */
export function Pager({ pathname, searchParams, page, pageSize, total }: Props) {
  if (total <= pageSize) return null;
  const pages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn =
    "inline-flex h-9 items-center rounded-full border border-kay-border px-4 text-[12px] font-medium text-kay-fg hover:border-kay-fg";
  const off = "inline-flex h-9 items-center rounded-full border border-kay-border-light px-4 text-[12px] font-medium text-kay-subtle";
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pages">
      <p className="text-[12px] text-kay-muted">
        {from}–{to} of {total}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(pathname, searchParams, page - 1)} className={btn}>
            ← Previous
          </Link>
        ) : (
          <span className={off}>← Previous</span>
        )}
        {page < pages ? (
          <Link href={hrefFor(pathname, searchParams, page + 1)} className={btn}>
            Next →
          </Link>
        ) : (
          <span className={off}>Next →</span>
        )}
      </div>
    </nav>
  );
}

export function pageFrom(value: string | string[] | undefined) {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}
