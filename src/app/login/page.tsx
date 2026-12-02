import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { ConfigNotice } from "@/components/ConfigNotice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (!isSupabaseConfigured) {
    return <ConfigNotice />;
  }

  const params = await searchParams;
  let initialError: string | null = null;
  if (params.error === "confirmation") {
    initialError =
      "We could not verify your email link. Please try signing in again.";
  } else if (params.error === "reset") {
    initialError =
      "That password reset link is invalid or has expired. Request a new one below.";
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your daily trips and earnings."
      footer={
        <>
          New here?{" "}
          <Link
            href="/signup"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm initialError={initialError} />
    </AuthShell>
  );
}
