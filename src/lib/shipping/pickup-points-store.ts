import "server-only";

import { readSiteSetting, writeSiteSetting } from "@/lib/site-settings";
import {
  PICKUP_POINTS_SETTING,
  normalizePickupPoint,
  type PickupPoint,
} from "@/lib/shipping/pickup-points";

/** Every drop location, active or not, as admins saved them. */
export async function listPickupPoints(): Promise<PickupPoint[]> {
  const { points } = await readSiteSetting<{ points: Partial<PickupPoint>[] }>(
    PICKUP_POINTS_SETTING,
    { points: [] },
  );
  return (Array.isArray(points) ? points : [])
    .map(normalizePickupPoint)
    .filter((point): point is PickupPoint => point != null);
}

export async function listActivePickupPoints(): Promise<PickupPoint[]> {
  return (await listPickupPoints()).filter((point) => point.active);
}

export async function savePickupPoints(raw: Partial<PickupPoint>[], userId?: string) {
  const points = raw
    .map(normalizePickupPoint)
    .filter((point): point is PickupPoint => point != null);
  const result = await writeSiteSetting(PICKUP_POINTS_SETTING, { points }, userId);
  return result.ok ? { ok: true as const, points } : result;
}
