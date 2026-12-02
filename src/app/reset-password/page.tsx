import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { ConfigNotice } from "@/components/ConfigNotice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured) {
    return <ConfigNotice />;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?error=reset");
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick a strong password you have not used before."
      footer={
        <>
          Need a fresh link?{" "}
          <Link
            href="/forgot-password"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Request another reset email
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
