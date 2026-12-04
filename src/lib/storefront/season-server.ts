import { readSiteSetting, writeSiteSetting } from "@/lib/site-settings";
import {
  DEFAULT_SEASON,
  SEASON_KEY,
  defaultCutoff,
  sanitizeSeason,
  type SeasonConfig,
} from "@/lib/season";

export async function getSeasonConfig(): Promise<SeasonConfig> {
  const config = sanitizeSeason(await readSiteSetting(SEASON_KEY, DEFAULT_SEASON));
  return { ...config, deliveryCutoff: config.deliveryCutoff || defaultCutoff() };
}

export async function saveSeasonConfig(input: Partial<SeasonConfig>, userId?: string) {
  const value = sanitizeSeason(input);
  const result = await writeSiteSetting(SEASON_KEY, value, userId);
  return result.ok ? { ok: true as const, value } : result;
}
