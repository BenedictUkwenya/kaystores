import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Key/value storefront settings (table `site_settings`, migration 048).
 * Reads never throw: a missing table or row falls back to the defaults,
 * so the shop keeps working before the migration is run.
 */
export async function readSiteSetting<T extends object>(
  key: string,
  fallback: T,
): Promise<T> {
  const admin = createAdminClient();
  if (!admin) return fallback;
  try {
    const { data, error } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (error || !data?.value || typeof data.value !== "object") return fallback;
    return { ...fallback, ...(data.value as Partial<T>) };
  } catch {
    return fallback;
  }
}

export async function writeSiteSetting(
  key: string,
  value: object,
  userId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Database is not configured." };
  const { error } = await admin.from("site_settings").upsert({
    key,
    value,
    updated_at: new Date().toISOString(),
    updated_by: userId ?? null,
  });
  if (error) {
    if (/site_settings/.test(error.message) && /does not exist|schema cache/i.test(error.message)) {
      return {
        ok: false,
        error: "Run migration 048_site_settings.sql in Supabase first, then save again.",
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
