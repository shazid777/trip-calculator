"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Trip } from "@/lib/types";
import { fetchTripsForRange } from "@/lib/trips";
import {
  getCachedMonthlyTrips,
  setCachedMonthlyTrips,
} from "@/lib/localCache";

interface UseMonthlyTripsArgs {
  client: SupabaseClient<Database> | null;
  userId: string;
  start: string;
  end: string;
  refreshToken: number;
  isOnline: boolean;
}

export function useMonthlyTrips({
  client,
  userId,
  start,
  end,
  refreshToken,
  isOnline,
}: UseMonthlyTripsArgs) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!client) {
      return;
    }

    let cancelled = false;
    setLoading(true);

    const cached = getCachedMonthlyTrips(userId, start, end);
    if (cached && !isOnline) {
      setTrips(cached);
      setError(null);
      setLoading(false);
      return;
    }

    fetchTripsForRange(client, userId, start, end)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setTrips(data);
        setError(null);
        setLoading(false);
        setCachedMonthlyTrips(userId, start, end, data);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const fallback = getCachedMonthlyTrips(userId, start, end);
        if (fallback) {
          setTrips(fallback);
          setError(null);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load monthly data.",
          );
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, userId, start, end, refreshToken, isOnline]);

  return { trips, loading, error };
}
