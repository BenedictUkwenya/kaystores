import { Header } from "@/components/layout/Header";
import { DashboardNavAttentionProvider } from "@/components/dashboard/DashboardNavAttention";
import { DashboardShell } from "@/components/dashboard/shell/DashboardShell";
import { getProfile, getProfileRole, getSessionUser } from "@/lib/auth/roles";
import { resolveAdminNavAttention } from "@/lib/dashboard/nav-attention";

export default async function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const role = user ? await getProfileRole(user.id) : null;

  // Not an admin: the page itself redirects; keep the plain shop chrome meanwhile.
  if (!user || role !== "admin") {
    return (
      <>
        <Header />
        <main className="min-h-[70vh] flex-1 bg-kay-bg">{children}</main>
      </>
    );
  }

  const [attention, profile] = await Promise.all([
    resolveAdminNavAttention(),
    getProfile(user.id),
  ]);

  return (
    <DashboardNavAttentionProvider attention={attention}>
      <DashboardShell
        role="admin"
        userName={profile?.fullName || null}
        userEmail={user.email ?? null}
      >
        {children}
      </DashboardShell>
    </DashboardNavAttentionProvider>
  );
}
