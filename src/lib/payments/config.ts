export type PaymentKind = "order" | "concierge" | "share" | "table";

export function isPaystackConfigured(): boolean {
  return Boolean(
    process.env.PAYSTACK_SECRET_KEY?.trim() &&
      process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim(),
  );
}

export function getPaystackSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) throw new Error("Paystack is not configured.");
  return key;
}

export function getPaystackPublicKey(): string {
  return process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim() ?? "";
}

export function isFlutterwaveConfigured(): boolean {
  return Boolean(
    process.env.FLUTTERWAVE_SECRET_KEY?.trim() &&
      process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY?.trim(),
  );
}

export function getFlutterwaveSecretKey(): string {
  const key = process.env.FLUTTERWAVE_SECRET_KEY?.trim();
  if (!key) throw new Error("Flutterwave is not configured.");
  return key;
}

export function getFlutterwavePublicKey(): string {
  return process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY?.trim() ?? "";
}

export function getFlutterwaveWebhookSecret(): string | undefined {
  return process.env.FLUTTERWAVE_WEBHOOK_SECRET?.trim() || undefined;
}

/**
 * Paystack references allow only alphanumeric plus `-`, `.`, `=`.
 * Use underscore so both Paystack and legacy Flutterwave `kind:id` parse.
 */
export function buildTxRef(kind: PaymentKind, id: string): string {
  return `${kind}_${id}`;
}

/**
 * Paystack refuses to reuse a reference, so every attempt gets its own:
 * `order_<id>.<random>`. Without this, paying again after a failed or
 * abandoned attempt fails with "Duplicate Transaction Reference".
 */
export function buildAttemptTxRef(kind: PaymentKind, id: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${buildTxRef(kind, id)}.${suffix}`;
}

/** Reads `kind_<id>`, `kind:<id>` (Flutterwave) and `kind_<id>.<attempt>`. */
export function parseTxRef(
  txRef: string,
): { kind: PaymentKind; id: string } | null {
  const match = /^(order|concierge|share|table)[_:]([0-9a-f-]{36})(?:\.[0-9a-z]{1,24})?$/i.exec(
    txRef.trim(),
  );
  if (!match) return null;
  return { kind: match[1].toLowerCase() as PaymentKind, id: match[2] };
}
