-- Trip Calculator - initial schema
-- Run this in the Supabase SQL editor or via `supabase db push`.

create extension if not exists "pgcrypto";

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_date date not null default current_date,
  distance numeric(10, 2) not null default 0,
  fare numeric(12, 2) not null default 0,
  expense_rate numeric(10, 2) not null default 8,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_distance_non_negative check (distance >= 0),
  constraint trips_fare_non_negative check (fare >= 0),
  constraint trips_expense_rate_non_negative check (expense_rate >= 0)
);

comment on table public.trips is 'Individual ride-sharing trips owned by an authenticated user.';
comment on column public.trips.expense_rate is 'Operating expense rate snapshot (BDT per KM) captured when the trip was created.';

create index if not exists trips_user_date_idx
  on public.trips (user_id, trip_date);

create index if not exists trips_user_date_created_idx
  on public.trips (user_id, trip_date, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trips_set_updated_at on public.trips;

create trigger trips_set_updated_at
  before update on public.trips
  for each row
  execute function public.set_updated_at();

alter table public.trips enable row level security;

drop policy if exists "Users can view own trips" on public.trips;
create policy "Users can view own trips"
  on public.trips
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own trips" on public.trips;
create policy "Users can insert own trips"
  on public.trips
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own trips" on public.trips;
create policy "Users can update own trips"
  on public.trips
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own trips" on public.trips;
create policy "Users can delete own trips"
  on public.trips
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.trips to authenticated;
