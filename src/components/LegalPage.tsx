import Link from "next/link";
import { Car } from "lucide-react";
import type { ReactNode } from "react";
import { getSupportEmail } from "@/lib/site";

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalPage({ title, updated, children }: LegalPageProps) {
  const supportEmail = getSupportEmail();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-slate-900"
          aria-label="Trip Calculator home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Car className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            Trip Calculator
          </span>
        </Link>

        <h1 className="mt-8 text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Last updated: {updated}</p>

        <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-600 shadow-sm sm:p-8 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 text-xs text-slate-400 sm:flex-row">
          <p>Trip Calculator · Made for ride-sharing drivers in Bangladesh.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-slate-600">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-slate-600">
              Terms
            </Link>
            <Link href="/dashboard" className="hover:text-slate-600">
              Dashboard
            </Link>
          </div>
        </div>

        {supportEmail ? (
          <p className="mt-4 text-center text-xs text-slate-400">
            Questions?{" "}
            <a
              href={`mailto:${supportEmail}`}
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              {supportEmail}
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
