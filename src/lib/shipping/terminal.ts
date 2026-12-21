import "server-only";

import { createHash } from "crypto";
import type { AddressDetails, BuyerDetails, Order, OrderItem } from "@/types/order";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveShippingHub, type ShippingHub } from "@/lib/shipping/hubs";
import { getShippingSettings } from "@/lib/shipping/settings";
import { resolveTerminalCity } from "@/lib/shipping/terminal-cities";
import { defaultParcelFor } from "@/lib/shipping/parcel-defaults";
import {
  MANUAL_RATE_ID,
  MANUAL_SHIPMENT_ID,
} from "@/types/shipping-settings";
import { kayDeliveryAmount } from "@/lib/shipping/kay-delivery-prices";

const API_URL = "https://api.terminal.africa/v1";

type TerminalAddress = {
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip?: string;
  country: string;
  is_residential: boolean;
};

type TerminalRate = {
  id?: string;
  rate_id?: string;
  amount: number;
  currency: string;
  carrier_name: string;
  carrier_rate_description?: string;
  delivery_time?: string;
  delivery_date?: string;
};

type TerminalShipment = {
  shipment_id?: string;
  id?: string;
  status?: string;
  extras?: {
    tracking_number?: string;
    tracking_url?: string;
    carrier_tracking_url?: string;
    shipping_label?: string;
  };
};

export type ShippingQuote = {
  token: string;
  carrierName: string;
  serviceName?: string;
  amount: number;
  currency: string;
  deliveryEta?: string;
  deliveryDate?: string;
  hubId?: string;
  hubName?: string;
  /** manual = Kay delivery; terminal = live carrier */
  kind?: "manual" | "terminal";
  rateId?: string;
};

function getSecretKey(): string {
  const secret = process.env.TERMINAL_AFRICA_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error("Shipping is not configured. Please contact Kay Stores.");
  }
  return secret;
}

async function terminalFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | { data?: T; message?: string }
    | null;
  if (!response.ok || !body?.data) {
    throw new Error(body?.message ?? "Could not retrieve live delivery rates.");
  }
  return body.data;
}

function hubContact(hub: ShippingHub): BuyerDetails {
  return {
    fullName: hub.contactName,
    email: hub.contactEmail,
    phone: hub.contactPhone,
  };
}

function toTerminalCountry(country: string): string {
  const c = country.trim().toLowerCase();
  if (!c || c === "nigeria" || c === "nga" || c === "ng") return "NG";
  if (c.length === 2) return c.toUpperCase();
  return country.trim().toUpperCase();
}

/** Map free-text NG states to Terminal’s exact list (e.g. FCT → Abuja). */
function toTerminalState(state: string, countryCode: string): string {
  if (countryCode !== "NG") return state.trim();
  const n = state
    .trim()
    .toLowerCase()
    .replace(/\s+state$/, "")
    .replace(/\s+/g, " ");

  const aliases: Record<string, string> = {
    abuja: "Abuja",
    fct: "Abuja",
    "abuja fct": "Abuja",
    "federal capital territory": "Abuja",
    "port harcourt": "Rivers",
    portharcourt: "Rivers",
    ph: "Rivers",
    rivers: "Rivers",
    "akwa ibom": "Akwa Ibom",
    "cross river": "Cross River",
  };

  if (aliases[n]) return aliases[n];

  // Title-case unknown states (Lagos, Niger, …)
  return state
    .trim()
    .replace(/\s+state$/i, "")
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/** Terminal expects E.164 for NG, e.g. +2348012345678 */
function toTerminalPhone(phone: string, countryCode: string): string {
  const digits = phone.replace(/[^\d+]/g, "").trim();
  if (!digits) return phone;

  if (countryCode === "NG") {
    let n = digits.replace(/^\+/, "");
    if (n.startsWith("234")) {
      return `+${n}`;
    }
    if (n.startsWith("0")) {
      n = n.slice(1);
    }
    return `+234${n}`;
  }

  if (digits.startsWith("+")) return digits;
  return phone.trim();
}

function toTerminalAddress(
  address: AddressDetails,
  contact: BuyerDetails,
  cityOverride?: string,
): TerminalAddress {
  const [firstName, ...rest] = contact.fullName.trim().split(/\s+/);
  const country = toTerminalCountry(address.country || "Nigeria");
  const state = toTerminalState(address.state, country);
  return {
    name: contact.fullName,
    first_name: firstName || "Kay",
    last_name: rest.join(" ") || firstName || "Customer",
    email: contact.email,
    phone: toTerminalPhone(contact.phone, country),
    line1: address.line1,
    ...(address.line2 ? { line2: address.line2 } : {}),
    city: cityOverride?.trim() || address.city,
    state,
    ...(address.postalCode ? { zip: address.postalCode } : {}),
    country,
    is_residential: true,
  };
}

async function getParcel(items: OrderItem[]) {
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");
  const { data, error } = await admin
    .from("products")
    .select(
      "id, name, product_type, master_category, shipping_weight_kg, shipping_length_cm, shipping_width_cm, shipping_height_cm",
    )
    .in("id", items.map((item) => item.productId));
  if (error) throw new Error("Could not prepare this order for shipping.");

  const byId = new Map((data ?? []).map((product) => [product.id, product]));
  const sizeOf = (item: OrderItem) => {
    const product = byId.get(item.productId);
    const fallback = defaultParcelFor({
      productType: product?.product_type,
      masterCategory: product?.master_category,
      name: product?.name ?? item.name,
    });
    const pick = (value: unknown, def: number) => (Number(value) > 0 ? Number(value) : def);
    return {
      weightKg: pick(product?.shipping_weight_kg, fallback.weightKg),
      lengthCm: pick(product?.shipping_length_cm, fallback.lengthCm),
      widthCm: pick(product?.shipping_width_cm, fallback.widthCm),
      heightCm: pick(product?.shipping_height_cm, fallback.heightCm),
    };
  };
  const sizes = new Map(items.map((item) => [item.productId, sizeOf(item)]));

  const totalWeight = items.reduce(
    (total, item) => total + sizes.get(item.productId)!.weightKg * item.quantity,
    0,
  );
  const length = Math.max(...items.map((item) => sizes.get(item.productId)!.lengthCm));
  const width = Math.max(...items.map((item) => sizes.get(item.productId)!.widthCm));
  const height = items.reduce(
    (total, item) => total + sizes.get(item.productId)!.heightCm * item.quantity,
    0,
  );

  return {
    weight: totalWeight,
    weight_unit: "kg",
    length,
    width,
    height,
    dimension_unit: "cm",
    description: "Kay Stores order",
    items: items.map((item) => ({
      name: item.name,
      description: item.name,
      currency: "NGN",
      value: item.price,
      quantity: item.quantity,
      weight: sizes.get(item.productId)!.weightKg,
    })),
  };
}

function cartFingerprint(items: OrderItem[]) {
  return createHash("sha256")
    .update(items.map((item) => `${item.productId}:${item.quantity}`).sort().join("|"))
    .digest("hex");
}

export async function createManualShippingQuote(input: {
  items: OrderItem[];
  destination: AddressDetails;
}): Promise<ShippingQuote> {
  const settings = await getShippingSettings();
  if (!settings.manualEnabled) {
    throw new Error("Kay delivery is not available right now.");
  }
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");

  const { data, error } = await admin
    .from("shipping_quotes")
    .insert({
      terminal_shipment_id: MANUAL_SHIPMENT_ID,
      terminal_rate_id: MANUAL_RATE_ID,
      carrier_name: settings.manualLabel,
      service_name: settings.manualEta,
      amount: settings.manualFee,
      currency: "NGN",
      delivery_eta: settings.manualEta,
      delivery_date: null,
      destination: input.destination,
      cart_fingerprint: cartFingerprint(input.items),
      hub_id: null,
    })
    .select("token")
    .single();

  if (error || !data) throw new Error("Could not create Kay delivery option.");

  return {
    token: data.token,
    carrierName: settings.manualLabel,
    serviceName: settings.manualEta ?? undefined,
    amount: settings.manualFee,
    currency: "NGN",
    deliveryEta: settings.manualEta ?? undefined,
    hubName: "Kay",
    kind: "manual",
  };
}

export function isManualShippingQuote(quote: {
  terminal_shipment_id?: string | null;
  terminal_rate_id?: string | null;
}): boolean {
  return (
    quote.terminal_shipment_id === MANUAL_SHIPMENT_ID ||
    quote.terminal_rate_id === MANUAL_RATE_ID
  );
}

export async function quoteTerminalShipping(input: {
  items: OrderItem[];
  destination: AddressDetails;
  recipient: BuyerDetails;
}): Promise<ShippingQuote[]> {
  const settings = await getShippingSettings();
  if (!settings.terminalEnabled) {
    throw new Error("Live carrier rates are turned off. Choose Kay delivery instead.");
  }
  getSecretKey();
  const hub = await resolveShippingHub(input.destination.state);
  const contact = hubContact(hub);
  const country = toTerminalCountry(input.destination.country || "Nigeria");
  const state = toTerminalState(input.destination.state, country);
  const [cityResolved, pickupCity] = await Promise.all([
    resolveTerminalCity({
      state,
      city: input.destination.city,
      countryCode: country,
    }),
    resolveTerminalCity({
      state: toTerminalState(hub.address.state, "NG"),
      city: hub.address.city,
      countryCode: "NG",
    }),
  ]);
  const parcel = await getParcel(input.items);
  const pickup = toTerminalAddress(hub.address, contact, pickupCity.city);
  const shipment = await terminalFetch<TerminalShipment>("/shipments/quick", {
    method: "POST",
    body: JSON.stringify({
      pickup_address: pickup,
      return_address: pickup,
      delivery_address: toTerminalAddress(
        input.destination,
        input.recipient,
        cityResolved.city,
      ),
      parcel,
      shipment_purpose: "commercial",
      metadata: {
        source: "kay-stores",
        cart_fingerprint: cartFingerprint(input.items),
        hub_id: hub.id,
        hub_name: hub.name,
        original_city: cityResolved.originalCity,
        terminal_city: cityResolved.city,
      },
    }),
  });
  const shipmentId = shipment.shipment_id ?? shipment.id;
  if (!shipmentId) throw new Error("Terminal did not return a shipment reference.");
  const rates = await terminalFetch<TerminalRate[]>(`/rates/shipment?shipment_id=${encodeURIComponent(shipmentId)}&currency=NGN`);
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");

  const hubIdForDb = hub.id === "env-default" ? null : hub.id;
  const quotes: ShippingQuote[] = [];
  for (const rate of rates) {
    const rateId = rate.rate_id ?? rate.id;
    if (!rateId || !Number.isFinite(Number(rate.amount))) continue;
    const { data, error } = await admin.from("shipping_quotes").insert({
      terminal_shipment_id: shipmentId,
      terminal_rate_id: rateId,
      carrier_name: rate.carrier_name,
      service_name: rate.carrier_rate_description ?? null,
      amount: Math.round(Number(rate.amount)),
      currency: rate.currency || "NGN",
      delivery_eta: rate.delivery_time ?? null,
      delivery_date: rate.delivery_date ?? null,
      destination: input.destination,
      cart_fingerprint: cartFingerprint(input.items),
      hub_id: hubIdForDb,
    }).select("token").single();
    if (error || !data) throw new Error("Could not save delivery rate.");
    quotes.push({
      token: data.token,
      carrierName: rate.carrier_name,
      serviceName: rate.carrier_rate_description,
      amount: Math.round(Number(rate.amount)),
      currency: rate.currency || "NGN",
      deliveryEta: rate.delivery_time,
      deliveryDate: rate.delivery_date,
      hubId: hub.id,
      hubName: hub.name,
      kind: "terminal",
    });
  }
  return quotes.sort((a, b) => a.amount - b.amount);
}

export async function attachQuoteToOrder(orderId: string, token: string, items: OrderItem[]) {
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");
  const { data, error } = await admin
    .from("shipping_quotes")
    .update({ order_id: orderId, selected_at: new Date().toISOString() })
    .eq("token", token)
    .eq("cart_fingerprint", cartFingerprint(items))
    .gt("expires_at", new Date().toISOString())
    .is("order_id", null)
    .select("amount")
    .maybeSingle();
  if (error || !data) throw new Error("This delivery rate has expired. Please select a new rate.");
  return Number(data.amount);
}

export async function getSelectedQuoteAmount(
  token: string,
  items: OrderItem[],
  destination?: Pick<AddressDetails, "city" | "state"> | null,
) {
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");
  const { data, error } = await admin
    .from("shipping_quotes")
    .select("amount, destination, terminal_shipment_id, terminal_rate_id")
    .eq("token", token)
    .eq("cart_fingerprint", cartFingerprint(items))
    .gt("expires_at", new Date().toISOString())
    .is("order_id", null)
    .maybeSingle();
  if (error || !data) throw new Error("This delivery rate has expired. Please select a new rate.");
  const settings = await getShippingSettings();
  if (!settings.terminalEnabled && !isManualShippingQuote(data)) {
    throw new Error("Live carrier rates are turned off. Choose Kay delivery instead.");
  }
  if (isManualShippingQuote(data)) {
    const expected = destination ? kayDeliveryAmount(destination, data.terminal_rate_id) : null;
    if (expected == null || Number(data.amount) !== expected) {
      throw new Error("Delivery for this address changed. Please try again.");
    }
    return Number(data.amount);
  }
  const quoted = data.destination as Partial<AddressDetails> | null;
  if (destination && quoted) {
    const same = (a?: string, b?: string) =>
      (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
    if (!same(quoted.state, destination.state) || !same(quoted.city, destination.city)) {
      throw new Error("Your delivery address changed. Please pick a delivery rate again.");
    }
  }
  return Number(data.amount);
}

export async function arrangeTerminalShipment(order: Order) {
  const admin = createAdminClient();
  if (!admin) throw new Error("Shipping is temporarily unavailable.");
  const { data: existing } = await admin.from("shipments").select("id").eq("order_id", order.id).maybeSingle();
  if (existing) return;
  const { data: quote, error } = await admin
    .from("shipping_quotes")
    .select("*")
    .eq("order_id", order.id)
    .maybeSingle();
  if (error || !quote) throw new Error("No selected Terminal delivery rate was found.");

  const settings = await getShippingSettings();
  if (!isManualShippingQuote(quote) && !settings.terminalEnabled) {
    throw new Error("Terminal booking is paused. Arrange this delivery with Kay instead.");
  }

  if (isManualShippingQuote(quote)) {
    const { error: insertError } = await admin.from("shipments").insert({
      order_id: order.id,
      shipping_quote_id: quote.id,
      terminal_shipment_id: `${MANUAL_SHIPMENT_ID}-${order.id}`,
      terminal_rate_id: MANUAL_RATE_ID,
      carrier_name: quote.carrier_name,
      tracking_number: null,
      tracking_url: null,
      label_url: null,
      status: "manual",
      arranged_at: new Date().toISOString(),
      hub_id: null,
    });
    if (insertError) throw new Error("Could not mark Kay delivery as arranged.");
    await admin
      .from("orders")
      .update({
        status: "shipped",
        tracking_carrier: quote.carrier_name,
      })
      .eq("id", order.id);
    await admin
      .from("vendor_order_items")
      .update({
        fulfillment_status: "dispatched",
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", order.id)
      .eq("fulfillment_status", "qc_passed");
    return;
  }

  const shipment = await terminalFetch<TerminalShipment>("/shipments/pickup", {
    method: "POST",
    body: JSON.stringify({
      shipment_id: quote.terminal_shipment_id,
      rate_id: quote.terminal_rate_id,
    }),
  });
  const terminalShipmentId = shipment.shipment_id ?? shipment.id ?? quote.terminal_shipment_id;
  const extras = shipment.extras ?? {};
  const trackingUrl = extras.tracking_url ?? extras.carrier_tracking_url ?? null;
  const { error: insertError } = await admin.from("shipments").insert({
    order_id: order.id,
    shipping_quote_id: quote.id,
    terminal_shipment_id: terminalShipmentId,
    terminal_rate_id: quote.terminal_rate_id,
    carrier_name: quote.carrier_name,
    tracking_number: extras.tracking_number ?? null,
    tracking_url: trackingUrl,
    label_url: extras.shipping_label ?? null,
    status: shipment.status ?? "confirmed",
    arranged_at: new Date().toISOString(),
    hub_id: quote.hub_id ?? null,
  });
  if (insertError) throw new Error("Could not save Terminal shipment.");
  await admin.from("orders").update({
    status: "shipped",
    tracking_carrier: quote.carrier_name,
    tracking_number: extras.tracking_number ?? null,
    tracking_url: trackingUrl,
  }).eq("id", order.id);
  // Enum exists but was unused — hub QC finished; outbound carrier now owns delivery.
  await admin
    .from("vendor_order_items")
    .update({
      fulfillment_status: "dispatched",
      updated_at: new Date().toISOString(),
    })
    .eq("order_id", order.id)
    .eq("fulfillment_status", "qc_passed");
}
