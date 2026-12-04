import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SearchGroup } from "@/components/dashboard/shell/CommandPalette";

const LIMIT = 5;

/** Strip characters that would break a PostgREST or() filter. */
function clean(q: string) {
  return q.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

function humanize(value: unknown) {
  return typeof value === "string" ? value.replace(/_/g, " ") : undefined;
}

/** Search across orders, requests, products, vendors, people and messages for the Ctrl K palette. */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const q = clean(new URL(request.url).searchParams.get("q") ?? "");
    if (q.length < 2) return Response.json({ groups: [] });

    const db = createAdminClient();
    if (!db) return Response.json({ groups: [] });
    const like = `%${q}%`;

    const [orders, kitchen, concierge, products, vendors, people, threads] = await Promise.all([
      db
        .from("orders")
        .select("id, order_number, status, buyer, created_at")
        .or(`order_number.ilike.${like},buyer->>fullName.ilike.${like},buyer->>email.ilike.${like},buyer->>phone.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      db
        .from("table_requests")
        .select("id, reference, contact_name, contact_email, occasion, status")
        .or(`reference.ilike.${like},contact_name.ilike.${like},contact_email.ilike.${like},occasion.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      db
        .from("concierge_requests")
        .select("id, reference_number, product_name, contact_name, status")
        .or(`reference_number.ilike.${like},product_name.ilike.${like},contact_name.ilike.${like},contact_email.ilike.${like},brand.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      db
        .from("products")
        .select("id, name, brand, sku, status")
        .or(`name.ilike.${like},brand.ilike.${like},sku.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      db
        .from("vendors")
        .select("id, business_name, contact_name, contact_email, status")
        .or(`business_name.ilike.${like},contact_name.ilike.${like},contact_email.ilike.${like}`)
        .limit(LIMIT),
      db.from("profiles").select("id, full_name, role").ilike("full_name", like).limit(LIMIT),
      db
        .from("support_threads")
        .select("id, subject, status")
        .ilike("subject", like)
        .order("last_message_at", { ascending: false })
        .limit(LIMIT),
    ]);

    const groups: SearchGroup[] = [
      {
        label: "Gift orders",
        items: (orders.data ?? []).map((o) => {
          const buyer = (o.buyer ?? {}) as { fullName?: string; email?: string };
          return {
            href: `/admin/jobs/gift/${o.id}`,
            title: `#${o.order_number}`,
            subtitle: [buyer.fullName, buyer.email].filter(Boolean).join(" · "),
            meta: humanize(o.status),
          };
        }),
      },
      {
        label: "Kay Kitchen",
        items: (kitchen.data ?? []).map((r) => ({
          href: `/admin/jobs/kitchen/${r.id}`,
          title: `${r.reference}${r.occasion ? ` · ${r.occasion}` : ""}`,
          subtitle: r.contact_name ?? r.contact_email ?? undefined,
          meta: humanize(r.status),
        })),
      },
      {
        label: "Concierge",
        items: (concierge.data ?? []).map((r) => ({
          href: `/admin/jobs/concierge/${r.id}`,
          title: `${r.reference_number} · ${r.product_name}`,
          subtitle: r.contact_name ?? undefined,
          meta: humanize(r.status),
        })),
      },
      {
        label: "Products",
        items: (products.data ?? []).map((p) => ({
          href: `/admin/products/${p.id}/edit`,
          title: p.name,
          subtitle: [p.brand, p.sku].filter(Boolean).join(" · "),
          meta: humanize(p.status),
        })),
      },
      {
        label: "Vendors",
        items: (vendors.data ?? []).map((v) => ({
          href: `/admin/vendors/${v.id}`,
          title: v.business_name,
          subtitle: [v.contact_name, v.contact_email].filter(Boolean).join(" · "),
          meta: humanize(v.status),
        })),
      },
      {
        label: "People",
        items: (people.data ?? []).map((p) => ({
          href: `/admin/users?q=${encodeURIComponent(p.full_name ?? "")}`,
          title: p.full_name ?? "Unnamed",
          meta: humanize(p.role),
        })),
      },
      {
        label: "Messages",
        items: (threads.data ?? []).map((t) => ({
          href: `/admin/support?thread=${t.id}`,
          title: t.subject ?? "Conversation",
          meta: humanize(t.status),
        })),
      },
    ].filter((g) => g.items.length > 0);

    return Response.json({ groups });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
