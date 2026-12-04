import { requireAdmin } from "@/lib/auth/roles";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { FeedbackBoard } from "@/components/feedback/FeedbackBoard";

export default async function AdminFeedbackPage() {
  const auth = await requireAdmin();
  return (
    <DashboardLayout
      title="Feedback"
      description="Ideas, bugs and praise from shoppers."
    >
      <FeedbackBoard userId={auth.userId} isStaff embedded />
    </DashboardLayout>
  );
}
