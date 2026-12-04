import Link from "next/link";
import { requireAdmin } from "@/lib/auth/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapProductRow } from "@/types/product";
import { oneOf, param, plural, type ListSearchParams } from "@/lib/dashboard/list";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UrlListToolbar } from "@/components/dashboard/ListToolbar";
import { Pager, pageFrom } from "@/components/dashboard/Pager";
import { AdminProductCatalogue, type AdminProductRow } from "@/components/admin/AdminProductCatalogue";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { IconImport, IconPackage, IconPlus } from "@/components/ui/Icons";

const PAGE_SIZE = 40;

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "price_high", label: "Price: high to low" },
  { value: "price_low", label: "Price: low to high" },
  { value: "stock_low", label: "Lowest stock" },
];
const SORT_VALUES = SORTS.map((s) => s.value);

const STATUS_TABS = ["all", "live", "pending_review", "draft", "out", "archived"] as const;
const STATUS_LABELS: Record<(typeof STATUS_TABS)[number], string> = {
  all: "All",
  live: "Live",
  pending_review: "To review",
  draft: "Drafts",
  out: "Out of stock",
  archived: "Archived",
};

/** Escape characters that would break a PostgREST or() filter. */
function clean(q: string) {
  return q.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim();
}

export default async function AdminProductsPage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = clean(param(sp.q));
  const sort = oneOf(param(sp.sort), SORT_VALUES);
  const tab = oneOf(param(sp.tab), STATUS_TABS);
  const owner = param(sp.owner) || "all";
  const page = pageFrom(sp.page);
  const admin = createAdminClient()!;

  let query = admin.from("products").select("*, vendors(business_name)", { count: "exact" });
  if (q) query = query.or(`name.ilike.%${q}%,brand.ilike.%${q}%,sku.ilike.%${q}%`);
  if (tab === "out") query = query.lte("stock_quantity", 0);
  else if (tab !== "all") query = query.eq("status", tab);
  if (owner === "kay") query = query.is("vendor_id", null);
  else if (owner !== "all") query = query.eq("vendor_id", owner);

  switch (sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "name":
      query = query.order("name", { ascending: true });
      break;
    case "price_high":
      query = query.order("price", { ascending: false });
      break;
    case "price_low":
      query = query.order("price", { ascending: true });
      break;
    case "stock_low":
      query = query.order("stock_quantity", { ascending: true });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const [{ data, count }, vendorsRes, totalRes, reviewRes] = await Promise.all([
    query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    admin.from("vendors").select("id, business_name").eq("status", "approved").order("business_name"),
    admin.from("products").select("id", { count: "exact", head: true }),
    admin.from("products").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
  ]);

  const products: AdminProductRow[] = (data ?? []).map((row) => {
    const product = mapProductRow(row as Record<string, unknown>);
    const vendorsRaw = (row as { vendors?: { business_name?: string } | null }).vendors;
    const vendorName = vendorsRaw && typeof vendorsRaw === "object" ? vendorsRaw.business_name : null;
    return { ...product, vendorName: vendorName ? String(vendorName) : null };
  });
  const total = totalRes.count ?? 0;
  const toReview = reviewRes.count ?? 0;
  const filtered = Boolean(q) || tab !== "all" || owner !== "all";

  return (
    <DashboardLayout
      title="Products"
      description={`${plural(total, "product")} in the catalogue${toReview ? ` · ${toReview} to review` : ""}`}
      actions={
        <>
          <Link
            href="/admin/products/import"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-kay-border px-4 text-[12px] font-medium text-kay-fg hover:border-kay-fg"
          >
            <IconImport className="h-3.5 w-3.5" />
            Import
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-kay-accent px-4 text-[12px] font-medium text-kay-accent-fg"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Add product
          </Link>
        </>
      }
    >
      {total === 0 ? (
        <DashboardEmptyState
          icon={<IconPackage className="h-6 w-6" />}
          title="Catalogue is empty"
          description="Add a Kay-owned gift or import a vendor's products."
          actionHref="/admin/products/new?owner=kay"
          actionLabel="Add Kay product"
          secondaryHref="/admin/products/import"
          secondaryLabel="Import CSV"
        />
      ) : (
        <>
          <UrlListToolbar
            placeholder="Search name, brand or SKU…"
            tabs={STATUS_TABS.map((t) => ({
              value: t,
              label: STATUS_LABELS[t],
              count: t === "pending_review" && toReview ? toReview : undefined,
            }))}
            sorts={SORTS}
            filters={[
              {
                param: "owner",
                label: "Owner",
                options: [
                  { value: "all", label: "All owners" },
                  { value: "kay", label: "Kay Stores" },
                  ...(vendorsRes.data ?? []).map((v) => ({ value: v.id as string, label: v.business_name as string })),
                ],
              },
            ]}
            summary={filtered ? `${plural(count ?? 0, "product")} found` : undefined}
          />
          {products.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-kay-border-light px-4 py-12 text-center text-[13px] text-kay-muted">
              No products match. Try another search or filter.
            </p>
          ) : (
            <AdminProductCatalogue products={products} />
          )}
          <Pager pathname="/admin/products" searchParams={sp} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
        </>
      )}
    </DashboardLayout>
  );
}
