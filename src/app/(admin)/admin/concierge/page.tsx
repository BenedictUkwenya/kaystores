import { requireAdmin } from "@/lib/auth/roles";
import type { ListSearchParams } from "@/lib/dashboard/list";
import { AdminBoardPage } from "@/components/jobs/AdminBoardPage";

export default async function AdminConciergePage({ searchParams }: { searchParams: ListSearchParams }) {
  await requireAdmin();
  return <AdminBoardPage kind="concierge" searchParams={await searchParams} />;
}
