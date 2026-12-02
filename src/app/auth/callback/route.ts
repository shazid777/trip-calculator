import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const ALLOWED_NEXT_PATHS = new Set(["/dashboard", "/reset-password"]);

function resolveNextPath(requested: string | null): string {
  if (!requested || !ALLOWED_NEXT_PATHS.has(requested)) {
    return "/dashboard";
  }
  return requested;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = resolveNextPath(searchParams.get("next"));
  const callbackError = searchParams.get("error");

  if (isSupabaseConfigured && code && !callbackError) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  const errorTarget =
    next === "/reset-password"
      ? "/login?error=reset"
      : "/login?error=confirmation";
  return NextResponse.redirect(`${origin}${errorTarget}`);
}
