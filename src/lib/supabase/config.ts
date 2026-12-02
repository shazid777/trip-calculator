const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function isPlaceholder(value: string): boolean {
  const normalized = value.toLowerCase().trim();
  return (
    normalized === "" ||
    normalized.includes("your-project") ||
    normalized.includes("your-anon") ||
    normalized.includes("your-supabase") ||
    normalized.includes("placeholder") ||
    normalized.includes("example.com") ||
    normalized.includes("changeme")
  );
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const supabaseUrl = rawUrl.trim();
export const supabaseAnonKey = rawAnonKey.trim();

export const isSupabaseConfigured =
  !isPlaceholder(supabaseUrl) &&
  !isPlaceholder(supabaseAnonKey) &&
  isValidHttpUrl(supabaseUrl) &&
  supabaseAnonKey.length > 20;

export function requireSupabaseConfig(): { url: string; anonKey: string } {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.",
    );
  }
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}
