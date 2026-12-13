"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DRINK_SORTS } from "@/lib/drinks/catalog";
import { Spinner } from "@/components/ui/Spinner";

export function CellarSort({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-[12px] text-[var(--cellar-subtle)]">
      {pending && <Spinner className="h-3.5 w-3.5 text-[var(--cellar-gold)]" />}
      <span className="sr-only">Sort bottles</span>
      <select
        value={value}
        className="cellar-select"
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          if (e.target.value === "featured") next.delete("sort");
          else next.set("sort", e.target.value);
          const qs = next.toString();
          startTransition(() => router.replace(`${pathname}${qs ? `?${qs}` : ""}#bottles`, { scroll: false }));
        }}
      >
        {DRINK_SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}
