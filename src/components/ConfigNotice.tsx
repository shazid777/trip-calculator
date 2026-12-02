import { Car, ExternalLink } from "lucide-react";

export function ConfigNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Car className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Trip Calculator
            </h1>
            <p className="text-sm text-slate-500">
              Finish configuration to start using the dashboard.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Supabase credentials are missing. Cloud storage, authentication, and
          data synchronization need a Supabase project.
        </div>

        <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Required environment variables
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Create a <code className="rounded bg-slate-100 px-1.5 py-0.5">.env.local</code>{" "}
          file in the project root with:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key`}
        </pre>

        <ol className="mt-6 space-y-2 text-sm text-slate-600">
          <li>1. Create a project at supabase.com.</li>
          <li>
            2. Run the SQL in{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5">
              supabase/migrations/20260101000000_init.sql
            </code>{" "}
            in the Supabase SQL editor.
          </li>
          <li>
            3. Copy the Project URL and anon public key from Project Settings →
            API into the variables above.
          </li>
          <li>4. Restart the development server.</li>
        </ol>

        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Open Supabase dashboard
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </div>
    </main>
  );
}
