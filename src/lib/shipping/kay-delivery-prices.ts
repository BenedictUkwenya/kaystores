import { PRICING_CONFIG } from "@/lib/pricing/config";

export type DoorZone = "abuja" | "outside";

export type KayDeliveryChoice = {
  rateId: string;
  label: string;
  detail: string;
  amount: number;
  zone: DoorZone;
};

type Destination = {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  formattedAddress?: string;
};

function locationText(destination: Destination) {
  return [
    destination.city,
    destination.state,
    destination.line1,
    destination.line2,
    destination.formattedAddress,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Abuja anywhere in the address the shopper added. Otherwise outside. */
export function doorZone(destination: Destination): DoorZone {
  const text = locationText(destination);
  if (/\babuja\b/.test(text) || /\bfct\b/.test(text) || text.includes("federal capital")) {
    return "abuja";
  }
  return "outside";
}

const ZONE_DETAIL: Record<DoorZone, string> = {
  abuja: "Abuja",
  outside: "Outside Abuja",
};

export const DOOR_RATE_ID = "manual-door";
export const PICKUP_RATE_ID = "manual-pickup";

/** Door delivery and pickup from the courier's drop location, priced by the address. */
export function kayDeliveryChoices(destination: Destination): KayDeliveryChoice[] {
  const rates = PRICING_CONFIG.delivery;
  const zone = doorZone(destination);
  const abuja = zone === "abuja";
  return [
    {
      rateId: DOOR_RATE_ID,
      label: "Door delivery",
      detail: `${ZONE_DETAIL[zone]} · brought to your address`,
      amount: abuja ? rates.abujaDoor : rates.outsideDoor,
      zone,
    },
    {
      rateId: PICKUP_RATE_ID,
      label: "Pickup at drop location",
      detail: `${ZONE_DETAIL[zone]} · collect it from the assigned drop point near you`,
      amount: abuja ? rates.abujaPickup : rates.outsidePickup,
      zone,
    },
  ];
}

/** Price a Kay rate id for an address. Older ids ("manual") count as door delivery. */
export function kayDeliveryAmount(destination: Destination, rateId: string | null | undefined) {
  const choices = kayDeliveryChoices(destination);
  return (choices.find((c) => c.rateId === rateId) ?? choices[0]).amount;
}
