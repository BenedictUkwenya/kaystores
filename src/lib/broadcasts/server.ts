import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { readSiteSetting, writeSiteSetting } from "@/lib/site-settings";
import { getEmailSiteUrl } from "@/lib/site";
import { deliverKayEmailBatch, renderKayEmailHtml, type BatchDeliverResult } from "@/lib/email/render";
import type { NoticeEmailPayload } from "@/lib/email/types";
import {
  firstName,
  personalise,
  splitParagraphs,
  type BroadcastAudience,
  type BroadcastDraft,
  type BroadcastLogEntry,
} from "@/lib/broadcasts/templates";

export type BroadcastRecipient = { email: string; name: string | null };

const LOG_KEY = "broadcast_log";

function db() {
  const client = createAdminClient();
  if (!client) throw new Error("Database is not configured.");
  return client;
}

async function allAuthUsers(): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await db().auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error(error.message);
    users.push(...data.users);
    if (data.users.length < 100) break;
  }
  return users;
}

function dedupe(list: BroadcastRecipient[]): BroadcastRecipient[] {
  const seen = new Map<string, BroadcastRecipient>();
  for (const r of list) {
    const email = r.email.trim().toLowerCase();
    if (email && email.includes("@") && !seen.has(email)) seen.set(email, { ...r, email });
  }
  return [...seen.values()];
}

/**
 * Who an announcement goes to. Accounts only count once they have confirmed
 * their email (unconfirmed addresses bounce and hurt deliverability), and
 * suspended or blocked accounts are always left out.
 */
export async function resolveRecipients(audience: BroadcastAudience): Promise<BroadcastRecipient[]> {
  if (audience === "vendors") {
    const { data, error } = await db()
      .from("vendors")
      .select("contact_email, contact_name, business_name")
      .eq("status", "approved");
    if (error) throw new Error(error.message);
    return dedupe(
      (data ?? []).map((v) => ({
        email: String(v.contact_email ?? ""),
        name: firstName(v.contact_name as string | null) ?? (v.business_name as string | null),
      })),
    );
  }

  const [users, { data: profiles, error }] = await Promise.all([
    allAuthUsers(),
    db().from("profiles").select("id, full_name, role, account_status"),
  ]);
  if (error) throw new Error(error.message);
  const byId = new Map((profiles ?? []).map((p) => [String(p.id), p]));

  return dedupe(
    users
      .filter((u) => u.email && u.email_confirmed_at)
      .filter((u) => {
        const p = byId.get(u.id);
        if ((p?.account_status ?? "active") !== "active") return false;
        if (audience === "shoppers") return (p?.role ?? "customer") === "customer";
        return true;
      })
      .map((u) => {
        const p = byId.get(u.id);
        const full =
          (p?.full_name as string | null) ||
          (u.user_metadata?.full_name as string | undefined) ||
          (u.user_metadata?.name as string | undefined) ||
          null;
        return { email: u.email!, name: firstName(full) };
      }),
  );
}

export async function audienceCounts(): Promise<Record<BroadcastAudience, number>> {
  const [everyone, shoppers, vendors] = await Promise.all([
    resolveRecipients("everyone"),
    resolveRecipients("shoppers"),
    resolveRecipients("vendors"),
  ]);
  return { everyone: everyone.length, shoppers: shoppers.length, vendors: vendors.length };
}

function absoluteUrl(url: string, appUrl: string): string | undefined {
  const value = url.trim();
  if (!value) return undefined;
  if (/^https:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${appUrl.replace(/\/$/, "")}${value}`;
  return undefined;
}

export function payloadFor(draft: BroadcastDraft, recipient: BroadcastRecipient, appUrl: string): NoticeEmailPayload {
  const ctaUrl = absoluteUrl(draft.ctaUrl, appUrl);
  return {
    type: "announcement",
    appUrl,
    to: [recipient.email],
    subject: personalise(draft.subject, recipient.name),
    title: personalise(draft.title, recipient.name),
    paragraphs: splitParagraphs(draft.body).map((p) => personalise(p, recipient.name)),
    ctaUrl: ctaUrl && draft.ctaLabel.trim() ? ctaUrl : undefined,
    ctaLabel: ctaUrl && draft.ctaLabel.trim() ? draft.ctaLabel.trim() : undefined,
  };
}

export function previewHtml(draft: BroadcastDraft, sampleName: string | null): string {
  const payload = payloadFor(draft, { email: "preview@example.com", name: sampleName }, getEmailSiteUrl());
  return renderKayEmailHtml(payload as Parameters<typeof renderKayEmailHtml>[0]) ?? "";
}

export async function sendDraft(
  draft: BroadcastDraft,
  recipients: BroadcastRecipient[],
): Promise<BatchDeliverResult> {
  const appUrl = getEmailSiteUrl();
  const payloads = recipients.map((r) => payloadFor(draft, r, appUrl));
  return deliverKayEmailBatch(payloads as Parameters<typeof deliverKayEmailBatch>[0]);
}

export async function readBroadcastLog(): Promise<BroadcastLogEntry[]> {
  const value = await readSiteSetting<{ items: BroadcastLogEntry[] }>(LOG_KEY, { items: [] });
  return Array.isArray(value.items) ? value.items : [];
}

export async function appendBroadcastLog(entry: BroadcastLogEntry, userId?: string) {
  const items = await readBroadcastLog();
  await writeSiteSetting(LOG_KEY, { items: [entry, ...items].slice(0, 40) }, userId);
}
