"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Car,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  LogOut,
  RotateCw,
  User,
} from "lucide-react";
import type { SaveState } from "@/hooks/useDailyTrips";
import { formatDateLabel, formatDateTime } from "@/lib/dates";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/cn";

interface DashboardHeaderProps {
  email: string;
  selectedDate: string;
  saveState: SaveState;
  lastSavedAt: number | null;
  onRetry: () => void;
  onBeforeSignOut: () => Promise<void>;
}

export function DashboardHeader({
  email,
  selectedDate,
  saveState,
  lastSavedAt,
  onRetry,
  onBeforeSignOut,
}: DashboardHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  async function handleSignOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signingOut) {
      return;
    }
    const form = event.currentTarget;
    setSigningOut(true);
    try {
      await onBeforeSignOut();
    } catch {
      // Sign out even if the final save attempt fails.
    }
    form.submit();
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Car className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
              Trip Calculator
            </h1>
            <p className="truncate text-xs text-slate-500">
              {formatDateLabel(selectedDate)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <SyncStatus
            saveState={saveState}
            lastSavedAt={lastSavedAt}
            onRetry={onRetry}
          />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <User className="h-4 w-4" aria-hidden />
              </span>
              <span className="hidden max-w-[10rem] truncate sm:block">
                {email}
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
              >
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    Signed in as
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium text-slate-800">
                    {email}
                  </p>
                </div>
                <form action="/auth/signout" method="post" onSubmit={handleSignOut}>
                  <button
                    type="submit"
                    role="menuitem"
                    disabled={signingOut}
                    className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <LogOut className="h-4 w-4" aria-hidden />
                    )}
                    {signingOut ? "Saving and signing out..." : "Sign out"}
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

interface SyncStatusProps {
  saveState: SaveState;
  lastSavedAt: number | null;
  onRetry: () => void;
}

function SyncStatus({ saveState, lastSavedAt, onRetry }: SyncStatusProps) {
  if (saveState === "saving") {
    return (
      <span
        className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
        role="status"
      >
        <Spinner className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Saving...</span>
      </span>
    );
  }

  if (saveState === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
        title="Save failed. Click to retry."
      >
        <CloudOff className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden sm:inline">Save failed</span>
        <RotateCw className="h-3 w-3" aria-hidden />
      </button>
    );
  }

  if (saveState === "saved") {
    return (
      <span
        className={cn(
          "flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700",
        )}
        role="status"
        title={lastSavedAt ? `Saved at ${formatDateTime(lastSavedAt)}` : "Saved"}
      >
        <Check className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden sm:inline">
          Saved{lastSavedAt ? ` ${formatDateTime(lastSavedAt)}` : ""}
        </span>
      </span>
    );
  }

  return (
    <span
      className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
      role="status"
    >
      <Cloud className="h-3.5 w-3.5" aria-hidden />
      <span className="hidden sm:inline">Synced</span>
    </span>
  );
}
