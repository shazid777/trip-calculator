import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";
import type { ExpenseAdjustment, ExpenseAdjustmentInsert } from "./types";

type Client = SupabaseClient<Database>;

function toError(error: { message?: string } | null): Error | null {
  if (!error) {
    return null;
  }
  return new Error(error.message || "Database request failed.");
}

function normalizeAdjustment(row: {
  id: string;
  user_id: string;
  adjustment_date: string;
  category: string;
  amount: number;
  reason: string;
  created_at: string;
  updated_at: string;
}): ExpenseAdjustment {
  return {
    id: row.id,
    user_id: row.user_id,
    adjustment_date: row.adjustment_date,
    category: (row.category as ExpenseAdjustment["category"]) ?? "fuel",
    amount: Number(row.amount),
    reason: row.reason ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchAdjustmentsForDate(
  client: Client,
  userId: string,
  date: string,
): Promise<ExpenseAdjustment[]> {
  const { data, error } = await client
    .from("expense_adjustments")
    .select("*")
    .eq("user_id", userId)
    .eq("adjustment_date", date)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return (data ?? []).map(normalizeAdjustment);
}

export async function fetchAdjustmentsForRange(
  client: Client,
  userId: string,
  start: string,
  end: string,
): Promise<ExpenseAdjustment[]> {
  const { data, error } = await client
    .from("expense_adjustments")
    .select("*")
    .eq("user_id", userId)
    .gte("adjustment_date", start)
    .lte("adjustment_date", end)
    .order("adjustment_date", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return (data ?? []).map(normalizeAdjustment);
}

export async function insertAdjustment(
  client: Client,
  adjustment: ExpenseAdjustmentInsert,
): Promise<ExpenseAdjustment> {
  const { data, error } = await client
    .from("expense_adjustments")
    .upsert(adjustment, { onConflict: "id" })
    .select("*")
    .single();

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return normalizeAdjustment(data as ExpenseAdjustment);
}

export async function deleteAdjustmentRecord(
  client: Client,
  userId: string,
  id: string,
): Promise<void> {
  const { error } = await client
    .from("expense_adjustments")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  const failure = toError(error);
  if (failure) {
    throw failure;
  }
}
