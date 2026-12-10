"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type {
  ExpenseAdjustment,
  ExpenseAdjustmentCategory,
  ExpenseAdjustmentInsert,
} from "@/lib/types";
import {
  deleteAdjustmentRecord,
  fetchAdjustmentsForDate,
  fetchAdjustmentsForRange,
  insertAdjustment,
} from "@/lib/expenseAdjustments";
import { createRowId } from "@/lib/numbers";
import {
  addAdjustmentPendingDeletion,
  enqueueSyncAdjustment,
  getAdjustmentPendingDeletions,
  getAdjustmentSyncQueue,
  getCachedAdjustments,
  getCachedMonthlyAdjustments,
  removeAdjustmentPendingDeletion,
  removeFromAdjustmentSyncQueue,
  setCachedAdjustments,
  setCachedMonthlyAdjustments,
} from "@/lib/localCache";

interface UseExpenseAdjustmentsArgs {
  client: SupabaseClient<Database> | null;
  userId: string;
  date: string;
  start: string;
  end: string;
  refreshToken: number;
  isOnline: boolean;
  onChanged?: () => void;
  onError?: (message: string) => void;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function mergeQueuedAndPending(
  fetched: ExpenseAdjustment[],
  queued: ExpenseAdjustmentInsert[],
  pendingDeletions: string[],
  matches: (item: ExpenseAdjustmentInsert) => boolean,
): ExpenseAdjustment[] {
  const deleted = new Set(pendingDeletions);
  const byId = new Map<string, ExpenseAdjustment>();
  for (const item of fetched) {
    if (!deleted.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  for (const item of queued) {
    if (!matches(item) || deleted.has(item.id)) {
      continue;
    }
    byId.set(item.id, {
      id: item.id,
      user_id: item.user_id,
      adjustment_date: item.adjustment_date,
      category: item.category,
      amount: item.amount,
      reason: item.reason,
      created_at: byId.get(item.id)?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }
  return Array.from(byId.values()).sort((a, b) =>
    a.created_at === b.created_at
      ? a.id < b.id
        ? -1
        : 1
      : a.created_at < b.created_at
        ? -1
        : 1,
  );
}

export function useExpenseAdjustments({
  client,
  userId,
  date,
  start,
  end,
  refreshToken,
  isOnline,
  onChanged,
  onError,
}: UseExpenseAdjustmentsArgs) {
  const [daily, setDaily] = useState<ExpenseAdjustment[]>([]);
  const [monthly, setMonthly] = useState<ExpenseAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const clientRef = useRef(client);
  const userIdRef = useRef(userId);
  const dateRef = useRef(date);
  const startRef = useRef(start);
  const endRef = useRef(end);
  const isOnlineRef = useRef(isOnline);
  const dailyRef = useRef<ExpenseAdjustment[]>([]);
  const monthlyRef = useRef<ExpenseAdjustment[]>([]);
  const onChangedRef = useRef(onChanged);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    clientRef.current = client;
    userIdRef.current = userId;
    dateRef.current = date;
    startRef.current = start;
    endRef.current = end;
    isOnlineRef.current = isOnline;
    onChangedRef.current = onChanged;
    onErrorRef.current = onError;
  }, [client, userId, date, start, end, isOnline, onChanged, onError]);

  const applyDaily = useCallback((next: ExpenseAdjustment[]) => {
    dailyRef.current = next;
    setDaily(next);
    setCachedAdjustments(userIdRef.current, dateRef.current, next);
  }, []);

  const applyMonthly = useCallback((next: ExpenseAdjustment[]) => {
    monthlyRef.current = next;
    setMonthly(next);
    setCachedMonthlyAdjustments(
      userIdRef.current,
      startRef.current,
      endRef.current,
      next,
    );
  }, []);

  useEffect(() => {
    if (!client) {
      return;
    }
    let cancelled = false;
    setLoading(true);

    const queued = getAdjustmentSyncQueue();
    const pendingDeletions = getAdjustmentPendingDeletions();

    if (!isOnlineRef.current) {
      const cachedDaily = getCachedAdjustments(userIdRef.current, date);
      const cachedMonthly = getCachedMonthlyAdjustments(
        userIdRef.current,
        start,
        end,
      );
      if (cachedDaily || cachedMonthly) {
        applyDaily(
          mergeQueuedAndPending(cachedDaily ?? [], queued, pendingDeletions, (item) =>
            item.adjustment_date === date ? true : false,
          ),
        );
        applyMonthly(
          mergeQueuedAndPending(
            cachedMonthly ?? [],
            queued,
            pendingDeletions,
            (item) => item.adjustment_date >= start && item.adjustment_date <= end,
          ),
        );
        setLoadError(null);
        setLoading(false);
        return;
      }
    }

    Promise.all([
      fetchAdjustmentsForDate(client, userIdRef.current, date),
      fetchAdjustmentsForRange(client, userIdRef.current, start, end),
    ])
      .then(([dailyData, monthlyData]) => {
        if (cancelled) return;
        applyDaily(
          mergeQueuedAndPending(dailyData, queued, pendingDeletions, (item) =>
            item.adjustment_date === date ? true : false,
          ),
        );
        applyMonthly(
          mergeQueuedAndPending(
            monthlyData,
            queued,
            pendingDeletions,
            (item) => item.adjustment_date >= start && item.adjustment_date <= end,
          ),
        );
        setLoadError(null);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const cachedDaily = getCachedAdjustments(userIdRef.current, date);
        const cachedMonthly = getCachedMonthlyAdjustments(
          userIdRef.current,
          start,
          end,
        );
        if (cachedDaily || cachedMonthly) {
          applyDaily(
            mergeQueuedAndPending(cachedDaily ?? [], queued, pendingDeletions, (item) =>
              item.adjustment_date === date ? true : false,
            ),
          );
          applyMonthly(
            mergeQueuedAndPending(
              cachedMonthly ?? [],
              queued,
              pendingDeletions,
              (item) =>
                item.adjustment_date >= start && item.adjustment_date <= end,
            ),
          );
          setLoadError(null);
        } else {
          setLoadError(
            errorMessage(error, "Unable to load expense adjustments."),
          );
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, userId, date, start, end, refreshToken, isOnline, applyDaily, applyMonthly]);

  // Sync queued adjustments/deletions when back online.
  useEffect(() => {
    if (!client || !isOnline) {
      return;
    }
    let cancelled = false;
    const syncPending = async () => {
      for (const item of getAdjustmentSyncQueue()) {
        if (cancelled) break;
        try {
          await insertAdjustment(client, item);
          removeFromAdjustmentSyncQueue(item.id);
        } catch {
          // Retry on next online event.
        }
      }
      for (const id of getAdjustmentPendingDeletions()) {
        if (cancelled) break;
        try {
          await deleteAdjustmentRecord(client, userIdRef.current, id);
          removeAdjustmentPendingDeletion(id);
        } catch {
          // Retry on next online event.
        }
      }
    };
    void syncPending();
    return () => {
      cancelled = true;
    };
  }, [client, isOnline]);

  const addAdjustment = useCallback(
    async (
      amount: number,
      reason: string,
      category: ExpenseAdjustmentCategory = "fuel",
    ) => {
      const cleanReason = reason.trim();
      if (!Number.isFinite(amount) || amount === 0 || !cleanReason) {
        onErrorRef.current?.("Enter an amount and a reason.");
        return;
      }
      const adjustmentDate = dateRef.current;
      const insert: ExpenseAdjustmentInsert = {
        id: createRowId(),
        user_id: userIdRef.current,
        adjustment_date: adjustmentDate,
        category,
        amount: Math.round(amount * 100) / 100,
        reason: cleanReason.slice(0, 200),
      };
      const local: ExpenseAdjustment = {
        ...insert,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      applyDaily([...dailyRef.current, local].sort((a, b) =>
        a.created_at === b.created_at
          ? a.id < b.id
            ? -1
            : 1
          : a.created_at < b.created_at
            ? -1
            : 1,
      ));
      if (
        adjustmentDate >= startRef.current &&
        adjustmentDate <= endRef.current
      ) {
        applyMonthly([...monthlyRef.current, local]);
      }

      const clientNow = clientRef.current;
      if (!clientNow || !isOnlineRef.current) {
        enqueueSyncAdjustment(insert);
        onChangedRef.current?.();
        return;
      }

      setSaving(true);
      try {
        const saved = await insertAdjustment(clientNow, insert);
        applyDaily(dailyRef.current.map((item) => (item.id === saved.id ? saved : item)));
        applyMonthly(
          monthlyRef.current.map((item) => (item.id === saved.id ? saved : item)),
        );
      } catch (error) {
        enqueueSyncAdjustment(insert);
        onErrorRef.current?.(
          errorMessage(error, "Saved locally — will sync when you reconnect."),
        );
      } finally {
        setSaving(false);
        onChangedRef.current?.();
      }
    },
    [applyDaily, applyMonthly],
  );

  const removeAdjustment = useCallback(
    async (id: string) => {
      applyDaily(dailyRef.current.filter((item) => item.id !== id));
      applyMonthly(monthlyRef.current.filter((item) => item.id !== id));

      const wasQueued = getAdjustmentSyncQueue().some((item) => item.id === id);
      if (wasQueued) {
        removeFromAdjustmentSyncQueue(id);
        onChangedRef.current?.();
        return;
      }

      const clientNow = clientRef.current;
      if (!clientNow || !isOnlineRef.current) {
        addAdjustmentPendingDeletion(id);
        onChangedRef.current?.();
        return;
      }

      setSaving(true);
      try {
        await deleteAdjustmentRecord(clientNow, userIdRef.current, id);
      } catch (error) {
        addAdjustmentPendingDeletion(id);
        onErrorRef.current?.(
          errorMessage(error, "Removed locally — will sync when you reconnect."),
        );
      } finally {
        setSaving(false);
        onChangedRef.current?.();
      }
    },
    [applyDaily, applyMonthly],
  );

  return { daily, monthly, loading, saving, loadError, addAdjustment, removeAdjustment };
}
