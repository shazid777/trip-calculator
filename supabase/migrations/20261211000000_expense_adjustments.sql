-- Trip Calculator - manual per-day expense adjustments
-- Run this in the Supabase SQL editor or via `supabase db push`.

create table if not exists public.expense_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  adjustment_date date not null default current_date,
  category text not null default 'fuel',
  amount numeric(12, 2) not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_adjustments_category_valid
    check (category in ('fuel', 'mobil', 'subscription')),
  constraint expense_adjustments_amount_nonzero check (amount <> 0),
  constraint expense_adjustments_reason_length check (char_length(reason) <= 200)
);

comment on table public.expense_adjustments is 'Manual signed corrections to a day''s expenses (e.g. extra fuel), with a free-text reason.';
comment on column public.expense_adjustments.amount is 'Signed BDT correction: positive adds expense, negative reduces it.';
comment on column public.expense_adjustments.category is 'Expense category the correction applies to (fuel, mobil, subscription).';

create index if not exists expense_adjustments_user_date_idx
  on public.expense_adjustments (user_id, adjustment_date);

drop trigger if exists expense_adjustments_set_updated_at on public.expense_adjustments;
create trigger expense_adjustments_set_updated_at
  before update on public.expense_adjustments
  for each row
  execute function public.set_updated_at();

alter table public.expense_adjustments enable row level security;

drop policy if exists "Users can view own expense adjustments" on public.expense_adjustments;
create policy "Users can view own expense adjustments"
  on public.expense_adjustments
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own expense adjustments" on public.expense_adjustments;
create policy "Users can insert own expense adjustments"
  on public.expense_adjustments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own expense adjustments" on public.expense_adjustments;
create policy "Users can update own expense adjustments"
  on public.expense_adjustments
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own expense adjustments" on public.expense_adjustments;
create policy "Users can delete own expense adjustments"
  on public.expense_adjustments
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.expense_adjustments to authenticated;
