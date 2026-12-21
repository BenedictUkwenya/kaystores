/** Kay Stores pricing — aligned with client proposal. */

export type CatalogSegment = "gifting" | "after_dark";

/**
 * Local Paystack testing: set NEXT_PUBLIC_KAY_TEST_CHECKOUT=1 in .env.local
 * to drop MOV so a low-price test item can check out.
 * Turn off before production.
 */
export function isTestCheckoutMode(): boolean {
  return process.env.NEXT_PUBLIC_KAY_TEST_CHECKOUT === "1";
}

const testMode = isTestCheckoutMode();

const MOV_GIFTING = testMode ? 0 : 20_000;
const MOV_AFTER_DARK = testMode ? 0 : 20_000;

export const PRICING_CONFIG = {
  gifting: {
    label: "Luxury gifting",
    mov: MOV_GIFTING,
    /** Curation fee retired — product price is the listed price. */
    curationFeeRate: 0,
  },
  after_dark: {
    label: "Kay After Dark",
    mov: MOV_AFTER_DARK,
    curationFeeRate: 0,
  },
  delivery: {
    /** Abuja: delivered to the door. */
    abujaDoor: 6_000,
    /** Abuja: shopper collects it from the courier's assigned drop location. */
    abujaPickup: 3_000,
    /** Everywhere else (Minna included): delivered to the door. */
    outsideDoor: 8_000,
    /** Everywhere else: shopper collects it from the assigned drop location. */
    outsidePickup: 5_000,
  },
  taxRate: testMode ? 0 : 0.02,
} as const;
