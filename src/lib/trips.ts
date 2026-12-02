import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";
import type { Trip, TripInsert } from "./types";

type Client = SupabaseClient<Database>;

function toError(error: { message?: string } | null): Error | null {
  if (!error) {
    return null;
  }
  return new Error(error.message || "Database request failed.");
}

function normalizeTrip(row: Trip): Trip {
  return {
    ...row,
    distance: Number(row.distance),
    fare: Number(row.fare),
    expense_rate: Number(row.expense_rate),
  };
}

export async function fetchTripsForDate(
  client: Client,
  userId: string,
  date: string,
): Promise<Trip[]> {
  const { data, error } = await client
    .from("trips")
    .select("*")
    .eq("user_id", userId)
    .eq("trip_date", date)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return (data ?? []).map(normalizeTrip);
}

export async function fetchTripsForRange(
  client: Client,
  userId: string,
  start: string,
  end: string,
): Promise<Trip[]> {
  const { data, error } = await client
    .from("trips")
    .select("*")
    .eq("user_id", userId)
    .gte("trip_date", start)
    .lte("trip_date", end)
    .order("trip_date", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return (data ?? []).map(normalizeTrip);
}

export async function insertTrip(
  client: Client,
  trip: TripInsert,
): Promise<Trip> {
  const { data, error } = await client
    .from("trips")
    .upsert(trip, { onConflict: "id" })
    .select("*")
    .single();

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return normalizeTrip(data as Trip);
}

export async function updateTripValues(
  client: Client,
  userId: string,
  id: string,
  distance: number,
  fare: number,
): Promise<void> {
  const { error } = await client
    .from("trips")
    .update({
      distance,
      fare,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId);

  const failure = toError(error);
  if (failure) {
    throw failure;
  }
}

export async function deleteTripRecord(
  client: Client,
  userId: string,
  id: string,
): Promise<void> {
  const { error } = await client
    .from("trips")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  const failure = toError(error);
  if (failure) {
    throw failure;
  }
}

export async function fetchAllTrips(
  client: Client,
  userId: string,
): Promise<Trip[]> {
  const { data, error } = await client
    .from("trips")
    .select("*")
    .eq("user_id", userId)
    .order("trip_date", { ascending: true })
    .order("created_at", { ascending: true });

  const failure = toError(error);
  if (failure) {
    throw failure;
  }

  return (data ?? []).map(normalizeTrip);
}
