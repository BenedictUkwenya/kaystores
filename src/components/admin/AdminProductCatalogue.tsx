import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/product";
import { formatNaira } from "@/lib/data/home";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { AdminProductActions } from "@/components/admin/AdminProductActions";
import { AdminProductTagEditor } from "@/components/admin/AdminProductTagEditor";
import { AdminProductReviewActions } from "@/components/admin/AdminProductReviewActions";
import { IconPackage } from "@/components/ui/Icons";

export type AdminProductRow = Product & {
  vendorName: string | null;
};

/** Product rows. Search, filters and sort live in the URL toolbar on the page. */
export function AdminProductCatalogue({ products }: { products: AdminProductRow[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-kay-border-light bg-kay-surface-elevated">
      <ul className="divide-y divide-kay-border-light">
        {products.map((product) => {
          const cover = product.images?.[0];
          const out = product.stock_quantity <= 0;
          return (
            <li key={product.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
              <Link href={`/admin/products/${product.id}/edit`} className="group flex min-w-0 flex-1 items-center gap-3">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-kay-border-light bg-kay-surface">
                  {cover ? (
                    <Image src={cover} alt="" fill sizes="56px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-kay-subtle">
                      <IconPackage className="h-5 w-5" />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-medium text-kay-fg group-hover:underline">{product.name}</span>
                    <StatusBadge status={product.status ?? "live"} />
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-kay-muted">
                    {product.brand} · <span className="font-mono text-[11px]">{product.sku}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-kay-subtle">
                    {product.vendor_id ? (product.vendorName ?? "Vendor") : "Kay Stores"} ·{" "}
                    <span className={out ? "font-medium text-amber-700" : ""}>
                      {out ? "Out of stock" : `${product.stock_quantity} in stock`}
                    </span>
                  </span>
                </span>
              </Link>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                <span className="mr-auto text-[14px] font-medium tabular-nums text-kay-fg sm:mr-2">
                  {formatNaira(product.price)}
                </span>
                {product.status === "pending_review" ? (
                  <AdminProductReviewActions product={product} />
                ) : (
                  <>
                    <AdminProductTagEditor product={product} />
                    <AdminProductActions productId={product.id} productName={product.name} />
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
