"use client";

import { useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * router.refresh() returns straight away, so a button's spinner used to stop
 * before the new data showed up. This keeps `refreshing` true until it has.
 */
export function useRefresh() {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const refresh = useCallback(() => {
    startTransition(() => router.refresh());
  }, [router]);
  return { refresh, refreshing, router };
}
