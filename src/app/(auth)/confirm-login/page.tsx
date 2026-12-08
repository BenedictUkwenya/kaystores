import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ConfirmLoginForm } from "@/components/auth/ConfirmLoginForm";
import { safeNextPath } from "@/lib/auth/safe-next";

export const dynamic = "force-dynamic";

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const shown = name.length <= 2 ? name[0] : `${name.slice(0, 2)}`;
  return `${shown}${"•".repeat(Math.max(2, Math.min(6, name.length - shown.length)))}@${domain}`;
}

export default async function ConfirmLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/login");

  return <ConfirmLoginForm maskedEmail={maskEmail(user.email)} next={safeNextPath(next ?? null)} />;
}
