"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Trip } from "@/lib/types";
import {
  deleteTripRecord,
  fetchTripsForDate,
  insertTrip,
  updateTripValues,
} from "@/lib/trips";
import {
  createRowId,
  parseAmountInput,
  sanitizeAmountInput,
} from "@/lib/numbers";

export type SaveState = "idle" | "saving" | "saved" | "error";

export interface TripRow {
  key: string;
  persisted: boolean;
  distance: string;
  fare: string;
  expenseRate: number | null;
  date: string;
  createdAt: string;
  dirty: boolean;
}

interface UseDailyTripsArgs {
  client: SupabaseClient<Database> | null;
  userId: string;
  date: string;
  expenseRate: number;
  onChanged?: () => void;
  onError?: (message: string) => void;
}

const SAVE_DELAY_MS = 650;

function tripToRow(trip: Trip): TripRow {
  return {
    key: trip.id,
    persisted: true,
    distance: String(trip.distance),
    fare: String(trip.fare),
    expenseRate: trip.expense_rate,
    date: trip.trip_date,
    createdAt: trip.created_at,
    dirty: false,
  };
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function useDailyTrips({
  client,
  userId,
  date,
  expenseRate,
  onChanged,
  onError,
}: UseDailyTripsArgs) {
  const [rows, setRows] = useState<TripRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const rowsRef = useRef<TripRow[]>([]);
  const clientRef = useRef<SupabaseClient<Database> | null>(client);
  const userIdRef = useRef(userId);
  const rateRef = useRef(expenseRate);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const chainsRef = useRef<Map<string, Promise<void>>>(new Map());
  const inflightRef = useRef(0);
  const mountedRef = useRef(true);
  const onChangedRef = useRef(onChanged);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    clientRef.current = client;
    userIdRef.current = userId;
    rateRef.current = expenseRate;
    onChangedRef.current = onChanged;
    onErrorRef.current = onError;
  }, [client, userId, expenseRate, onChanged, onError]);

  const setRowsSync = useCallback(
    (updater: (previous: TripRow[]) => TripRow[]) => {
      const next = updater(rowsRef.current);
      rowsRef.current = next;
      setRows(next);
    },
    [],
  );

  const performSave = useCallback(
    async (key: string) => {
      const row = rowsRef.current.find((item) => item.key === key);
      const client = clientRef.current;
      if (!row || !row.dirty || !client) {
        return;
      }

      const distance = parseAmountInput(row.distance);
      const fare = parseAmountInput(row.fare);
      if (!row.persisted && distance <= 0 && fare <= 0) {
        setRowsSync((previous) =>
          previous.map((item) =>
            item.key === key ? { ...item, dirty: false } : item,
          ),
        );
        if (
          mountedRef.current &&
          inflightRef.current === 0 &&
          timersRef.current.size === 0
        ) {
          setSaveState("saved");
        }
        return;
      }

      const usedRate = row.persisted
        ? (row.expenseRate ?? rateRef.current)
        : rateRef.current;

      inflightRef.current += 1;
      if (mountedRef.current) {
        setSaveState("saving");
      }

      try {
        if (row.persisted) {
          await updateTripValues(
            client,
            userIdRef.current,
            row.key,
            distance,
            fare,
          );
        } else {
          const inserted = await insertTrip(client, {
            id: row.key,
            user_id: userIdRef.current,
            trip_date: row.date,
            distance,
            fare,
            expense_rate: usedRate,
          });

          setRowsSync((previous) =>
            previous.map((item) =>
              item.key === key
                ? {
                    ...item,
                    persisted: true,
                    expenseRate: inserted.expense_rate,
                    createdAt: inserted.created_at,
                  }
                : item,
            ),
          );
        }

        setRowsSync((previous) =>
          previous.map((item) =>
            item.key === key &&
            item.distance === row.distance &&
            item.fare === row.fare
              ? { ...item, dirty: false }
              : item,
          ),
        );

        onChangedRef.current?.();
      } catch (error) {
        if (mountedRef.current) {
          setSaveState("error");
        }
        onErrorRef.current?.(
          errorMessage(error, "Could not save your changes to the cloud."),
        );
      } finally {
        inflightRef.current = Math.max(0, inflightRef.current - 1);
        if (
          mountedRef.current &&
          inflightRef.current === 0 &&
          timersRef.current.size === 0
        ) {
          setSaveState((current) => (current === "error" ? current : "saved"));
          setLastSavedAt(Date.now());
        }
      }
    },
    [setRowsSync],
  );

  const enqueueSave = useCallback(
    (key: string) => {
      const previous = chainsRef.current.get(key) ?? Promise.resolve();
      const tracked = previous
        .catch(() => undefined)
        .then(() => performSave(key));
      chainsRef.current.set(key, tracked);
      void tracked.finally(() => {
        if (chainsRef.current.get(key) === tracked) {
          chainsRef.current.delete(key);
        }
      });
    },
    [performSave],
  );

  const scheduleSave = useCallback(
    (key: string) => {
      const existing = timersRef.current.get(key);
      if (existing) {
        clearTimeout(existing);
      }
      const timer = setTimeout(() => {
        timersRef.current.delete(key);
        enqueueSave(key);
      }, SAVE_DELAY_MS);
      timersRef.current.set(key, timer);
    },
    [enqueueSave],
  );

  useEffect(() => {
    const timers = timersRef.current;
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!client) {
      return;
    }

    let cancelled = false;

    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setLoading(true);
    setLoadError(null);
    rowsRef.current = [];
    setRows([]);

    fetchTripsForDate(client, userId, date)
      .then((data) => {
        if (cancelled) {
          return;
        }
        const next = data.map(tripToRow);
        rowsRef.current = next;
        setRows(next);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setLoadError(
          errorMessage(error, "Unable to load trips for this date."),
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, userId, date, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const updateRow = useCallback(
    (key: string, field: "distance" | "fare", raw: string) => {
      const value = sanitizeAmountInput(raw);
      setRowsSync((previous) =>
        previous.map((row) =>
          row.key === key ? { ...row, [field]: value, dirty: true } : row,
        ),
      );
      if (mountedRef.current) {
        setSaveState("saving");
      }
      scheduleSave(key);
    },
    [scheduleSave, setRowsSync],
  );

  const addRow = useCallback((): string => {
    const key = createRowId();
    const row: TripRow = {
      key,
      persisted: false,
      distance: "",
      fare: "",
      expenseRate: null,
      date,
      createdAt: new Date().toISOString(),
      dirty: false,
    };
    setRowsSync((previous) => [...previous, row]);
    return key;
  }, [date, setRowsSync]);

  const removeRow = useCallback(
    async (key: string) => {
      const timer = timersRef.current.get(key);
      if (timer) {
        clearTimeout(timer);
        timersRef.current.delete(key);
      }

      await chainsRef.current.get(key)?.catch(() => undefined);

      const row = rowsRef.current.find((item) => item.key === key);
      if (!row) {
        return;
      }

      if (row.persisted) {
        const client = clientRef.current;
        if (!client) {
          return;
        }
        try {
          if (mountedRef.current) {
            setSaveState("saving");
          }
          await deleteTripRecord(client, userIdRef.current, key);
        } catch (error) {
          if (mountedRef.current) {
            setSaveState("error");
          }
          onErrorRef.current?.(
            errorMessage(error, "Could not delete this trip."),
          );
          return;
        }
      }

      setRowsSync((previous) => previous.filter((item) => item.key !== key));

      if (mountedRef.current) {
        setSaveState("saved");
        setLastSavedAt(Date.now());
      }
      onChangedRef.current?.();
    },
    [setRowsSync],
  );

  const flush = useCallback(async () => {
    const keys = new Set<string>();

    timersRef.current.forEach((timer, key) => {
      clearTimeout(timer);
      timersRef.current.delete(key);
      keys.add(key);
    });

    rowsRef.current.forEach((row) => {
      if (row.dirty) {
        keys.add(row.key);
      }
    });

    keys.forEach((key) => enqueueSave(key));

    const pending = Array.from(keys)
      .map((key) => chainsRef.current.get(key))
      .filter((value): value is Promise<void> => Boolean(value));

    await Promise.allSettled(pending);
  }, [enqueueSave]);

  useEffect(() => {
    const handlePageHide = () => {
      void flush();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void flush();
      }
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const hasPendingEdits =
        rowsRef.current.some((row) => row.dirty) ||
        timersRef.current.size > 0;
      if (hasPendingEdits) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [flush]);

  const saveRowNow = useCallback(
    (key: string) => {
      const timer = timersRef.current.get(key);
      if (timer) {
        clearTimeout(timer);
        timersRef.current.delete(key);
      }
      const row = rowsRef.current.find((item) => item.key === key);
      if (row?.dirty) {
        enqueueSave(key);
      }
    },
    [enqueueSave],
  );

  const retry = useCallback(() => {
    rowsRef.current.forEach((row) => {
      if (row.dirty) {
        enqueueSave(row.key);
      }
    });
  }, [enqueueSave]);

  return {
    rows,
    loading,
    loadError,
    saveState,
    lastSavedAt,
    updateRow,
    addRow,
    removeRow,
    flush,
    saveRowNow,
    retry,
    reload,
  };
}
