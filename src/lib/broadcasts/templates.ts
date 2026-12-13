/** Shared (client + server) shapes and ready-made copy for admin announcements. */

export const BROADCAST_AUDIENCES = ["everyone", "shoppers", "vendors"] as const;
export type BroadcastAudience = (typeof BROADCAST_AUDIENCES)[number];

export const AUDIENCE_LABELS: Record<BroadcastAudience, { label: string; hint: string }> = {
  everyone: { label: "Everyone with an account", hint: "Shoppers, vendors and admins" },
  shoppers: { label: "Shoppers only", hint: "Accounts that aren't vendors or admins" },
  vendors: { label: "Approved vendors", hint: "Sent to each vendor's contact email" },
};

export type BroadcastDraft = {
  audience: BroadcastAudience;
  subject: string;
  title: string;
  /** Paragraphs separated by a blank line. {name} becomes the person's first name. */
  body: string;
  ctaLabel: string;
  /** A path on the site (/gifts) or a full https:// link. */
  ctaUrl: string;
};

export type BroadcastLogEntry = {
  id: string;
  audience: BroadcastAudience;
  subject: string;
  sentAt: string;
  sentBy: string | null;
  sent: number;
  failed: number;
};

export const BROADCAST_TEMPLATES: { id: string; label: string; draft: BroadcastDraft }[] = [
  {
    id: "december",
    label: "December gifting",
    draft: {
      audience: "everyone",
      subject: "It's December. Who's on your list?",
      title: "December is here, {name}",
      body: [
        "Hi {name},",
        "It's officially December, the season for showing the people you love just how much they mean to you. Mum, your partner, your best friend, the team that carried you all year: we're here to help you gift every one of them in the best way possible.",
        "Choose from gifts we've hand-picked for the season, add a personal note, and we'll take care of the rest. You can keep it anonymous, or have us tell them about it right on the day.",
        "Not sure what to get? Tell our concierge who it's for and we'll find something they'll love.",
        "Let's make this December one they'll remember.",
      ].join("\n\n"),
      ctaLabel: "Start gifting",
      ctaUrl: "/gifts",
    },
  },
  {
    id: "vendor-prices",
    label: "Vendor price check",
    draft: {
      audience: "vendors",
      subject: "Quick check before the December rush: are your prices still right?",
      title: "Ready for December?",
      body: [
        "Hi {name},",
        "December is our busiest season, and lots of shoppers will be buying gifts on Kay over the next few weeks.",
        "Before the rush, please take a few minutes to look over your products. Are your prices still the same? Is your stock up to date? If anything needs changing, update it from your vendor dashboard so customers always see the right price.",
        "If you need a hand, just reply to this email.",
        "Thank you for being part of Kay.",
      ].join("\n\n"),
      ctaLabel: "Check my products",
      ctaUrl: "/vendor/products",
    },
  },
];

export function splitParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

export function firstName(fullName: string | null | undefined): string | null {
  return fullName?.trim().split(/\s+/)[0] || null;
}

/** Replace {name}, or drop it gracefully when the name is unknown. */
export function personalise(text: string, name: string | null): string {
  if (name?.trim()) return text.replace(/\{name\}/g, name.trim());
  return text
    .replace(/\b(Hi|Hello|Hey|Dear) \{name\}/g, "$1 there")
    .replace(/,?\s*\{name\}(?=[,.!?:]|$)/g, "")
    .replace(/\{name\}/g, "there");
}
