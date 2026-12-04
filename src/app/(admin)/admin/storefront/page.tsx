import { requireAdmin } from "@/lib/auth/roles";
import { ADMIN_NAV, DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { getProducts } from "@/lib/products/queries";
import { getHomePicksConfig } from "@/lib/storefront/home-picks";
import { getSeasonConfig } from "@/lib/storefront/season-server";
import {
  AdminHomePicksEditor,
  type PickerProduct,
} from "@/components/admin/AdminHomePicksEditor";
import { AdminSeasonForm } from "@/components/admin/AdminSeasonForm";

export const dynamic = "force-dynamic";

export default async function AdminStorefrontPage() {
  await requireAdmin();
  const [{ products }, homePicks, season] = await Promise.all([
    getProducts({ pageSize: 1000, sort: "name-asc" }),
    getHomePicksConfig(),
    getSeasonConfig(),
  ]);

  const catalogue: PickerProduct[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    brand: product.brand,
    price: product.price,
    image: product.images[0] ?? null,
  }));

  return (
    <DashboardLayout
      role="admin"
      nav={ADMIN_NAV}
      eyebrow="Catalogue"
      title="Storefront"
      description="Choose what the home page shows, and switch the Christmas theme on or off."
      badge="Admin"
    >
      <div className="space-y-12">
        <section>
          <h2 className="font-serif text-[22px] text-kay-fg">Home carousel</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-kay-muted">
            The &ldquo;Picked for you&rdquo; row on the home page. Add products in the order
            you want them. Empty slots can be topped up with a fresh random mix on every visit.
          </p>
          <div className="mt-6">
            <AdminHomePicksEditor initial={homePicks} catalogue={catalogue} />
          </div>
        </section>

        <section>
          <h2 className="font-serif text-[22px] text-kay-fg">Christmas theme</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-kay-muted">
            Snow, fairy lights, the advent calendar and the festive home page. On Auto it runs
            from 1 December to 6 January. Admin, vendor, checkout and After Dark pages are
            never decorated.
          </p>
          <div className="mt-6">
            <AdminSeasonForm initial={season} />
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
