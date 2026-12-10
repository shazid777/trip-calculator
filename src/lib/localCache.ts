import type { ExpenseAdjustment, ExpenseAdjustmentInsert, Trip, TripInsert } from "@/lib/types";

const DAILY_CACHE_PREFIX = "trip-calculator:cache:daily:";
const MONTHLY_CACHE_PREFIX = "trip-calculator:cache:monthly:";
const SYNC_QUEUE_KEY = "trip-calculator:sync-queue";
const PENDING_DELETIONS_KEY = "trip-calculator:pending-deletions";

function isStorageAvailable(): boolean {
  try {
    const testKey = "__tc_storage_test__";
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

const storageAvailable = isStorageAvailable();

export function getCachedTrips(userId: string, date: string): Trip[] | null {
  if (!storageAvailable) return null;
  try {
    const raw = window.localStorage.getItem(`${DAILY_CACHE_PREFIX}${userId}:${date}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCachedTrips(
  userId: string,
  date: string,
  trips: Trip[]
): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(
      `${DAILY_CACHE_PREFIX}${userId}:${date}`,
      JSON.stringify(trips)
    );
  } catch {
    // Ignore quota errors.
  }
}

export function getCachedMonthlyTrips(
  userId: string,
  start: string,
  end: string
): Trip[] | null {
  if (!storageAvailable) return null;
  try {
    const raw = window.localStorage.getItem(
      `${MONTHLY_CACHE_PREFIX}${userId}:${start}:${end}`
    );
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCachedMonthlyTrips(
  userId: string,
  start: string,
  end: string,
  trips: Trip[]
): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(
      `${MONTHLY_CACHE_PREFIX}${userId}:${start}:${end}`,
      JSON.stringify(trips)
    );
  } catch {
    // Ignore quota errors.
  }
}

export function clearCachedTrips(userId: string): void {
  if (!storageAvailable) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith(`${DAILY_CACHE_PREFIX}${userId}:`) ||
          key.startsWith(`${MONTHLY_CACHE_PREFIX}${userId}:`) ||
          key.startsWith(`trip-calculator:cache:adjustments:${userId}:`) ||
          key.startsWith(`trip-calculator:cache:adjustments-monthly:${userId}:`))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore errors.
  }
}

export function getSyncQueue(): TripInsert[] {
  if (!storageAvailable) return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function setSyncQueue(queue: TripInsert[]): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore quota errors.
  }
}

export function enqueueSyncTrip(trip: TripInsert): void {
  const queue = getSyncQueue();
  const existing = queue.findIndex((item) => item.id === trip.id);
  if (existing !== -1) {
    queue[existing] = trip;
  } else {
    queue.push(trip);
  }
  setSyncQueue(queue);
}

export function removeFromSyncQueue(id: string): void {
  const queue = getSyncQueue().filter((item) => item.id !== id);
  setSyncQueue(queue);
}

export function clearSyncQueue(): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.removeItem(SYNC_QUEUE_KEY);
  } catch {
    // Ignore errors.
  }
}

export function getPendingDeletions(): string[] {
  if (!storageAvailable) return [];
  try {
    const raw = window.localStorage.getItem(PENDING_DELETIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addPendingDeletion(id: string): void {
  if (!storageAvailable) return;
  try {
    const existing = getPendingDeletions();
    if (!existing.includes(id)) {
      existing.push(id);
      window.localStorage.setItem(PENDING_DELETIONS_KEY, JSON.stringify(existing));
    }
  } catch {
    // Ignore quota errors.
  }
}

export function removePendingDeletion(id: string): void {
  if (!storageAvailable) return;
  try {
    const existing = getPendingDeletions().filter((deletionId) => deletionId !== id);
    window.localStorage.setItem(PENDING_DELETIONS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore errors.
  }
}

export function clearPendingDeletions(): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.removeItem(PENDING_DELETIONS_KEY);
  } catch {
    // Ignore errors.
  }
}

export function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

// --- Expense adjustments (per-day manual corrections) ---

const ADJUSTMENT_CACHE_PREFIX = "trip-calculator:cache:adjustments:";
const ADJUSTMENT_MONTHLY_CACHE_PREFIX =
  "trip-calculator:cache:adjustments-monthly:";
const ADJUSTMENT_SYNC_QUEUE_KEY = "trip-calculator:adjustment-sync-queue";
const ADJUSTMENT_PENDING_DELETIONS_KEY =
  "trip-calculator:adjustment-pending-deletions";

export function getCachedAdjustments(
  userId: string,
  date: string,
): ExpenseAdjustment[] | null {
  if (!storageAvailable) return null;
  try {
    const raw = window.localStorage.getItem(
      `${ADJUSTMENT_CACHE_PREFIX}${userId}:${date}`,
    );
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCachedAdjustments(
  userId: string,
  date: string,
  adjustments: ExpenseAdjustment[],
): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(
      `${ADJUSTMENT_CACHE_PREFIX}${userId}:${date}`,
      JSON.stringify(adjustments),
    );
  } catch {
    // Ignore quota errors.
  }
}

export function getCachedMonthlyAdjustments(
  userId: string,
  start: string,
  end: string,
): ExpenseAdjustment[] | null {
  if (!storageAvailable) return null;
  try {
    const raw = window.localStorage.getItem(
      `${ADJUSTMENT_MONTHLY_CACHE_PREFIX}${userId}:${start}:${end}`,
    );
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCachedMonthlyAdjustments(
  userId: string,
  start: string,
  end: string,
  adjustments: ExpenseAdjustment[],
): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(
      `${ADJUSTMENT_MONTHLY_CACHE_PREFIX}${userId}:${start}:${end}`,
      JSON.stringify(adjustments),
    );
  } catch {
    // Ignore quota errors.
  }
}

export function getAdjustmentSyncQueue(): ExpenseAdjustmentInsert[] {
  if (!storageAvailable) return [];
  try {
    const raw = window.localStorage.getItem(ADJUSTMENT_SYNC_QUEUE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function setAdjustmentSyncQueue(
  queue: ExpenseAdjustmentInsert[],
): void {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(
      ADJUSTMENT_SYNC_QUEUE_KEY,
      JSON.stringify(queue),
    );
  } catch {
    // Ignore quota errors.
  }
}

export function enqueueSyncAdjustment(
  adjustment: ExpenseAdjustmentInsert,
): void {
  const queue = getAdjustmentSyncQueue();
  const existing = queue.findIndex((item) => item.id === adjustment.id);
  if (existing !== -1) {
    queue[existing] = adjustment;
  } else {
    queue.push(adjustment);
  }
  setAdjustmentSyncQueue(queue);
}

export function removeFromAdjustmentSyncQueue(id: string): void {
  const queue = getAdjustmentSyncQueue().filter((item) => item.id !== id);
  setAdjustmentSyncQueue(queue);
}

export function getAdjustmentPendingDeletions(): string[] {
  if (!storageAvailable) return [];
  try {
    const raw = window.localStorage.getItem(
      ADJUSTMENT_PENDING_DELETIONS_KEY,
    );
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addAdjustmentPendingDeletion(id: string): void {
  if (!storageAvailable) return;
  try {
    const existing = getAdjustmentPendingDeletions();
    if (!existing.includes(id)) {
      existing.push(id);
      window.localStorage.setItem(
        ADJUSTMENT_PENDING_DELETIONS_KEY,
        JSON.stringify(existing),
      );
    }
  } catch {
    // Ignore quota errors.
  }
}

export function removeAdjustmentPendingDeletion(id: string): void {
  if (!storageAvailable) return;
  try {
    const existing = getAdjustmentPendingDeletions().filter(
      (deletionId) => deletionId !== id,
    );
    window.localStorage.setItem(
      ADJUSTMENT_PENDING_DELETIONS_KEY,
      JSON.stringify(existing),
    );
  } catch {
    // Ignore errors.
  }
}
