-- Trip Calculator - allow direct net-profit adjustments
-- Run this in the Supabase SQL editor or via `supabase db push`.
-- Depends on 20261211000000_expense_adjustments.sql.

alter table public.expense_adjustments
  drop constraint if exists expense_adjustments_category_valid;

alter table public.expense_adjustments
  add constraint expense_adjustments_category_valid
  check (category in ('fuel', 'mobil', 'subscription', 'profit'));

comment on column public.expense_adjustments.category is 'Adjustment target: fuel/mobil/subscription expense, or profit (direct net-profit correction).';
comment on column public.expense_adjustments.amount is 'Signed BDT correction. Expenses: positive adds expense. Profit: positive adds to net profit.';
