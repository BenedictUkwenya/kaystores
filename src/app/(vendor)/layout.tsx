import { Header } from "@/components/layout/Header";
import { DashboardNavAttentionProvider } from "@/components/dashboard/DashboardNavAttention";
import { DashboardShell } from "@/components/dashboard/shell/DashboardShell";
import {
  getProfile,
  getProfileRole,
  getSessionUser,
  getVendorByUserId,
} from "@/lib/auth/roles";
import { resolveVendorNavAttention } from "@/lib/dashboard/nav-attention";

export default async function VendorGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const role = user ? await getProfileRole(user.id) : null;
  const vendor = role === "vendor" && user ? await getVendorByUserId(user.id) : null;

  // Only approved vendors get the dashboard chrome; everyone else sees the
  // onboarding / pending pages inside the normal shop header.
  if (!user || !vendor || vendor.status !== "approved") {
    return (
      <>
        <Header />
        <main className="min-h-[70vh] flex-1 bg-kay-bg">{children}</main>
      </>
    );
  }

  const [attention, profile] = await Promise.all([
    resolveVendorNavAttention(vendor.id),
    getProfile(user.id),
  ]);

  return (
    <DashboardNavAttentionProvider attention={attention}>
      <DashboardShell
        role="vendor"
        userName={vendor.businessName || profile?.fullName || null}
        userEmail={user.email ?? null}
      >
        {children}
      </DashboardShell>
    </DashboardNavAttentionProvider>
  );
}
