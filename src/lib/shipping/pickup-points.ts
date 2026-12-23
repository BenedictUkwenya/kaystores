import { matchNigerianState } from "@/lib/geo/nigeria";

/** A courier drop location where a shopper can collect a pickup order. */
export type PickupPoint = {
  id: string;
  name: string;
  /** Canonical state name from the Nigerian states list, e.g. "Abuja", "Lagos". */
  state: string;
  city: string;
  address: string;
  phone: string;
  active: boolean;
};

export const PICKUP_POINTS_SETTING = "pickup_points";

/** Clean one point from admin input; null if it has no name or address. */
export function normalizePickupPoint(raw: Partial<PickupPoint>): PickupPoint | null {
  const name = String(raw.name ?? "").trim().slice(0, 120);
  const address = String(raw.address ?? "").trim().slice(0, 300);
  const state = matchNigerianState(String(raw.state ?? "")) ?? "";
  if (!name || !address || !state) return null;
  return {
    id: String(raw.id ?? "").trim() || crypto.randomUUID(),
    name,
    state,
    city: String(raw.city ?? "").trim().slice(0, 80),
    address,
    phone: String(raw.phone ?? "").trim().slice(0, 40),
    active: raw.active !== false,
  };
}

/** Active points in the shopper's state, the ones in their city first. */
export function pickupPointsFor(
  points: PickupPoint[],
  destination: { city?: string; state?: string },
): PickupPoint[] {
  const state = matchNigerianState(destination.state);
  if (!state) return [];
  const city = (destination.city ?? "").trim().toLowerCase();
  return points
    .filter((point) => point.active && point.state === state)
    .sort((a, b) => {
      const aHere = city && a.city.toLowerCase() === city ? 0 : 1;
      const bHere = city && b.city.toLowerCase() === city ? 0 : 1;
      return aHere - bHere || a.name.localeCompare(b.name);
    });
}

/** One line for emails, admin and the order page. */
export function pickupPointLine(point: Pick<PickupPoint, "address" | "city" | "phone">) {
  return [point.address, point.city, point.phone ? `Tel ${point.phone}` : ""]
    .filter(Boolean)
    .join(", ");
}
