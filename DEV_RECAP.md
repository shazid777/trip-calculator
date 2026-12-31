# Trip Calculator — Development Recap

## Overview
Production-ready ride-sharing income/expense tracker for Bangladesh (BDT/KM). Next.js 16 App Router, Tailwind 4, Supabase Auth + RLS.

## 2026-12-14 (today) — Summary

Three features shipped, each committed and pushed to `origin/main` (Vercel auto-deploys):

| Commit | Feature |
|---|---|
| `ec63131` | Manual per-day **mobil + Uber subscription** adjustments (± with reason, same editor as fuel) |
| `435ba52` | Trip-table footer (desktop + mobile) shows **adjusted day totals** — expense deductions raise footer Net Profit |
| `dd83d0e` | Uber subscription is **prepaid / tracking-only** — shown everywhere, never in Total Expenses or Net Profit |

- **Manual adjustments now cover all expense rows:** tap **Total Expenses → Fuel / Mobil (oil) / Uber subscription row**. Fuel/Mobil ± moves that expense, total expenses, net profit (inversely), and profit/KM; subscription ± only moves the tracked subscription amount (§10). Signed amount + required reason, list with delete + subtotal (`AdjustmentEditor.tsx`), same Supabase `expense_adjustments` table + offline queues — **no new migration needed** (categories already allowed by the §6/§7 migrations).
- **Deduction rule (confirmed & now visible in the trip table too):** deducting any expense raises Net Profit by the same amount, everywhere (cards, dialogs, monthly, history, CSV, trip-table footer + mobile totals strip, with an explanatory `Includes day adjustments vs trip rows…` note when the footer differs from the row sum).
- **Expense model changed:** expenses = fuel 6 + mobil 0.5 = **6.5/KM**; Uber subscription 0.5/KM is accumulated/shown (`totalSubscription`, monthly `Subscription (prepaid)` tile, breakdown row) but excluded from expenses/profit because it was paid in advance. Historical days recompute under the new model.
- **Verified:** `npm test` 25/25 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.
- Details: §8–10 below.

## 2026-12-11 — Summary

Two features shipped, each committed and pushed to `origin/main` (Vercel auto-deploys):

| Commit | Feature |
|---|---|
| `83beceb` | Avg Trip Value + manual per-day **fuel** adjustments (± with reason) |
| `baa9cc5` | Manual per-day **net-profit** adjustments (same ± editor on the Net Profit card) |

- **Avg Trip Value** = total fare ÷ trip count — daily card, monthly tile + history column, CSV exports.
- **Manual adjustments** (fuel + profit): tap **Total Expenses → Fuel row**, or **Net Profit card**. Signed amount + required reason, list with delete + subtotal. Fuel ± moves expenses/profit inversely; profit ± moves net profit only. Both flow into daily/monthly totals, profit/KM, best-earning-day, and CSV. Shared editor: `src/components/dashboard/AdjustmentEditor.tsx`.
- **Storage:** Supabase `expense_adjustments` table (RLS like `trips`) + offline localStorage cache/sync queues via `useExpenseAdjustments` hook. **Action required:** run migrations `20261211000000_expense_adjustments.sql` then `20261212000000_profit_adjustments.sql` in Supabase SQL Editor (until then adjustments save locally only).
- **Verified:** `npm test` 21/21 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.
- Details: §6–7 below.

## Today's Changes

### 1. Expense Calculation Restructure (per-km subscription)
**Files:**
- `src/lib/constants.ts`
  - `FUEL_RATE_PER_KM`: `6.5` → `6`
  - Added `SUBSCRIPTION_PER_KM = 0.5`
  - Removed `SUBSCRIPTION_PER_DAY = 58.33`
  - `VARIABLE_EXPENSE_RATE_PER_KM` now = fuel (6) + mobil (0.5) + subscription (0.5) = **7tk/KM**
- `src/lib/types.ts`: Added `subscriptionCost: number` to `TripFinancials`
- `src/lib/calculations.ts`: `calculateTripFinancials` computes subscription = distance × 0.5, included in expense. `summarizeTrips` removed flat daily fee; net profit = fare − expenses (subscription already inside expenses).
- `src/components/dashboard/ExpenseBreakdownDialog.tsx`: Subscription row now shows `৳0.50/KM × distance` instead of `৳58.33/day`.
- `tests/calculations.test.mts`: Updated expected values for new per-km model.

### 2. Dec 5 Fuel Adjustment
**Files:**
- `src/lib/constants.ts`: Added `DEC5_ADJUSTMENT_DATE = "2026-12-05"` and `DEC5_FUEL_ADJUSTMENT = 140`
- `src/lib/calculations.ts`:
  - `applyDec5FuelAdjustment(summary, date)` — deducts ৳140 from fuel/expenses, adds ৳140 to net profit when date is Dec 5.
  - `applyDec5FuelAdjustmentToMonthly(summary)` — applies same adjustment to monthly summary days and recomputes `bestEarningDay`.
- `src/components/dashboard/DashboardClient.tsx`: Applies daily adjustment to `summary` and monthly adjustment to `monthlySummary`.
- `src/components/dashboard/ExpenseBreakdownDialog.tsx`: Shows "Previous addition (fuel) −৳140" line when viewing Dec 5.

### 3. Offline Mode / PWA Support
**New files:**
- `public/sw.js` — Service worker: caches static assets (HTML, JS, CSS, images), navigation fallback to cache when offline, cache-first for assets.
- `public/manifest.json` — PWA manifest (`display: standalone`, icons).
- `src/hooks/useOnlineStatus.ts` — Tracks `navigator.onLine`.
- `src/lib/localCache.ts` — localStorage cache layer:
  - `getCachedTrips` / `setCachedTrips` (daily)
  - `getCachedMonthlyTrips` / `setCachedMonthlyTrips` (monthly range)
  - `getSyncQueue` / `enqueueSyncTrip` / `removeFromSyncQueue` (pending writes)
  - `getPendingDeletions` / `addPendingDeletion` / `removePendingDeletion`
- `src/hooks/useDailyTrips.ts` — Offline read from cache, offline write to cache + sync queue, auto-sync on reconnect, offline deletion via pending-deletions list.
- `src/hooks/useMonthlyTrips.ts` — Offline monthly cache with fallback.
- `src/components/dashboard/DashboardClient.tsx` — Registers service worker, passes `isOnline` to hooks, shows offline banner when disconnected.

**Modified files:**
- `src/app/layout.tsx` — Added `export const manifest = "/manifest.json"`.
- `src/proxy.ts` — Excluded `sw.js` and `manifest.json` from Next.js middleware so they're served directly.

### 4. Dec 6 Fuel Adjustment (previous fuel carry forward)
**Files:**
- `src/lib/constants.ts`: Added `DEC6_ADJUSTMENT_DATE = "2026-12-06"` and `DEC6_FUEL_ADJUSTMENT = 145` alongside existing Dec 5 constants.
- `src/lib/calculations.ts`:
  - `applyDec6FuelAdjustment(summary, date)` — deducts ৳145 from fuel/expenses, adds ৳145 to net profit when date is Dec 6.
  - `applyDec6FuelAdjustmentToMonthly(summary)` — applies same adjustment to monthly summary days and recomputes `bestEarningDay`.
- `src/components/dashboard/DashboardClient.tsx`: Applies both Dec 5 and Dec 6 adjustments to daily summary; applies each to monthly summary when its date falls in range.
- `src/components/dashboard/ExpenseBreakdownDialog.tsx`: Shows "Previous addition (fuel) −৳140" for Dec 5 and "Previous fuel carry forward −৳145" for Dec 6.
- `DEV_RECAP.md`: Updated key context line.

## How to Use Offline
1. Visit the site online once and sign in (installs service worker).
2. **Add to Home Screen** (Android: Chrome menu → Add to Home screen; iOS: Share → Add to Home Screen).
3. Turn off Wi-Fi; launch from home screen. App loads from cache.
4. Add/edit/delete trips — saved to localStorage, shows offline banner.
5. Reconnect to Wi-Fi; open app → queued changes auto-sync to Supabase.

### 5. Hosting Fixes — Slow / Failed Loads on Vercel Free
**Problem:** Vercel + Supabase Free project pauses after ~7 days of inactivity, causing slow first loads or failed loads (307 redirects on cron pings).

**Fix (dashboard only, no code changes):**
- Set `NEXT_PUBLIC_SITE_URL=https://trip-calculator-alpha.vercel.app` in **Vercel → Project Settings → Environment Variables**.
- Added a free uptime monitor (cron-job.org / UptimeRobot) pinging `https://trip-calculator-alpha.vercel.app/dashboard` every 5 minutes so Vercel / Supabase never go idle.
- Enabled **"Treat redirects as success"** in the cron-job.org job's Advanced settings (Vercel 307-redirects to /login on unauthenticated root/dashboard requests; the redirect still confirms the stack is responding).

**Why no code change:** The app uses the Supabase JS client (REST over HTTPS to `NEXT_PUBLIC_SUPABASE_URL`), not direct PostgreSQL connections, so a connection-pooler change does not apply.

### 6. Avg Trip Value + Manual Fuel Adjustments
**Avg Trip Value** (= total fare ÷ trip count, `averageTripValue` in `SummaryMetrics`/`DailyHistoryRow`):
- Daily: "Avg Trip Value" card in `SummaryCards.tsx` (hint "Fare ÷ trips").
- Monthly: tile in `MonthlyReport.tsx`, column in `DailyHistory.tsx`, and CSV export rows (daily + monthly) in `DashboardClient.tsx`.

**Manual per-day fuel adjustments** (tap Total Expenses → tap the Fuel row in `ExpenseBreakdownDialog.tsx` to expand):
- Expandable section lists existing adjustments with reason + signed amount (+ adds expense / − reduces expense), delete (trash) per entry, and a subtotal. Add form: Add/Reduce expense toggle, amount (BDT), required reason (max 200 chars).
- Adjustments are signed and applied by `applyExpenseAdjustments` / `applyExpenseAdjustmentsToMonthly` in `src/lib/calculations.ts` (after Dec 5/6 credits): they move fuel, total expenses, net profit, and profit/KM; monthly totals and best-earning-day recompute. Dec 5/6 hardcoded credits unchanged.
- Storage: new Supabase table `expense_adjustments` (`supabase/migrations/20261211000000_expense_adjustments.sql` — **must be run in Supabase SQL editor / `supabase db push`**), RLS policies mirroring `trips`. Data layer `src/lib/expenseAdjustments.ts`; types in `src/lib/supabase/database.types.ts`.
- Offline: `src/lib/localCache.ts` adjustment caches (daily + monthly ranges) + sync queue + pending deletions; hook `src/hooks/useExpenseAdjustments.ts` mirrors `useDailyTrips` (offline write → queue → auto-sync on reconnect; queued items merge into server fetches so nothing disappears on refetch).
- Tests: avg-trip-value and adjustment (+/−, monthly per-day, empty no-op) cases in `tests/calculations.test.mts`.

### 7. Manual Net Profit Adjustments
Same ± editor as fuel, on the Net Profit card:
- Tap **Net Profit** card → `NetProfitDialog.tsx` shows fare − expenses subtotal, manual profit adjustments, and final net profit. Shared form/list extracted to `AdjustmentEditor.tsx` (used by both fuel and profit sections; `positiveTone` flips colors: profit + = emerald).
- Category `"profit"` in the same `expense_adjustments` table/hook/offline queues: positive adds to net profit directly, negative reduces it; **expenses/fuel unchanged**. Applied by the same `applyExpenseAdjustments*` helpers; tracked as `totalProfitAdjustment` on `SummaryMetrics`/`DailyHistoryRow`; monthly totals, best-earning-day, and CSV exports include it. Net Profit card hint shows `Profit adj. ±৳… · tap to edit` when active.
- DB: migration `20261212000000_profit_adjustments.sql` widens the category check to include `'profit'` (**run in Supabase SQL editor / `supabase db push`**, after the §6 migration).

## 8. Manual Mobil + Uber Subscription Adjustments (2026-12-14, commit `ec63131`)
Same ± editor as fuel, now on all three expense rows in `ExpenseBreakdownDialog.tsx` (refactored to a sections-driven `ExpandableBreakdownRow`; one section expanded at a time):
- Tap **Total Expenses → Mobil (oil) row** or **Uber subscription row** → signed amount + required reason, list with delete + subtotal; row hint shows `includes manual adjustments ±৳…`; totals section lists each non-empty category.
- Categories `"mobil"` / `"subscription"` already existed in `ExpenseAdjustmentCategory`, the calculation helpers, and the DB check constraint (`20261211000000` + `20261212000000` migrations) — **no new migration needed**. `applyExpenseAdjustments*` moves that category's cost, total expenses, net profit (inverse), and profit/KM; monthly totals/best-day/CSV include them. *(Subscription half of this was superseded the same day by §10: tracking-only.)*
- New tracked totals: `totalMobilAdjustment` / `totalSubscriptionAdjustment` on `SummaryMetrics`/`DailyHistoryRow` (`src/lib/types.ts`, all aggregate builders in `calculations.ts`). Daily + monthly CSV export both lines. Total Expenses card hint now joins non-zero parts, e.g. `Fuel +৳50 · Mobil −৳20 · tap to edit` (fallback `Tap to adjust`).
- `ExpenseBreakdownDialog` `onAddAdjustment` now takes a `category` arg; `DashboardClient.tsx` passes it through to `addAdjustment`. Offline behavior unchanged (same hook/queues).
- Tests: mobil ±, subscription ±, combined three-category day, monthly per-day mobil/subscription (+ best-day/profit-per-KM) in `tests/calculations.test.mts`. Verified: `npm test` 25/25 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.

## 9. Trip-table footer uses adjusted day totals (2026-12-14, commit `435ba52`)
`TripTable` now accepts the adjusted daily `summary` from `DashboardClient`: the desktop `<tfoot>` Total row and a new mobile totals strip show `summary.totalExpenses` / `summary.netProfit` (manual fuel/mobil/profit adjustments + Dec 5/6 credits included; subscription tracking-only per §10), so deducting any expense raises the footer Net Profit by the same amount. When adjusted totals differ from the raw per-trip sums, a note explains the gap: `Includes day adjustments vs trip rows: expenses ±৳… · net profit ±৳…`. Verified: `npm test` 25/25 · typecheck · lint · build.

## 10. Uber subscription is prepaid — tracking only, never in expenses (2026-12-14, commit `dd83d0e`)
`calculateTripFinancials` now computes `expense = fuel + mobil` only (6.5/KM); `subscriptionCost` (0.5/KM) is still calculated and shown everywhere (`totalSubscription` daily/monthly, breakdown row, monthly tile) but is **never** included in `totalExpenses`/`netProfit`/`profitPerKm`. Manual `"subscription"` adjustments likewise only move `totalSubscription`/`totalSubscriptionAdjustment` — `applyExpenseAdjustments` excludes them from `totalAdjustment` (early-return now also checks `subscriptionAdjustment` so tracking-only adjustments still record). UI: breakdown totals section adds `Uber subscription (prepaid — not included above) ৳…`; subscription editor copy says tracking-only; monthly tile renamed `Subscription (prepaid)`; Total Expenses card hint no longer lists Uber-subs adjustments; CSV line renamed `Subscription — prepaid, not in expenses (BDT)`. `VARIABLE_EXPENSE_RATE_PER_KM` = fuel + mobil = 6.5. Tests updated (new model + tracking-only subscription cases). Verified: `npm test` 25/25 · typecheck · lint · build.

## 11. Profit Percentage per Trip (2026-12-27)

Each trip row in the daily trip table now shows profit percentage:
`(netProfit ÷ fare) × 100`. Added to:

- **Desktop trip table:** new "Profit %" column (between Gross / KM and Action).
- **Mobile trip card:** Profit % in each trip's summary row.
- **Desktop totals footer:** overall profit % for the day.
- **`src/lib/format.ts`:** new `formatProfitPercentage()` helper. Zero-fare trips
  display `0%` instead of NaN/Infinity.

**Files:**
- `src/lib/format.ts` — Added `formatProfitPercentage`.
- `src/components/dashboard/TripTable.tsx` — Compute `profitPercentage` per trip
  (`roundMoney(safeDivide(netProfit, fare) * 100)`), render it in desktop rows,
  mobile cards, and footer totals.

**Verified:** `npm test` 25/25 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.

## 12. Weekly Performance Review (2026-12-31)

A new weekly performance review section is shown below the monthly report. Each month is divided into 7-day chunks starting from day 1 (e.g. 1-7, 8-14, 15-21, 22-28, 29-end for a 31-day month):

- **Week summary tiles:** total distance, trips, fare, expenses, net profit, profit/KM
- **Best / Worst week:** week number and date range with highest/lowest net profit
- **Expandable week rows:** each week expands to show per-week metrics plus best day, worst day, best KM day, and worst KM day with dates and values

**Files:**
- `src/lib/types.ts` — Added `WeekInfo`, `WeeklyStats`, `WeeklySummary` interfaces
- `src/lib/dates.ts` — Added `getWeekBoundaries`, `getWeekNumber`, `formatWeekLabel`
- `src/lib/calculations.ts` — Added `summarizeWeeks` to aggregate daily rows into weeks
- `src/components/dashboard/WeeklyReport.tsx` — New collapsible weekly breakdown component
- `src/components/dashboard/DashboardClient.tsx` — Wires up `weeklySummary` and renders `WeeklyReport` below `MonthlyReport`

**Verified:** `npm test` 26/26 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.


## 13. Weekly summary timezone bug fix (2026-12-31)

Fixed `summarizeWeeks` excluding the last day of the month from the final week. The bug was comparing `Date` objects where `new Date("YYYY-MM-DD")` creates UTC midnight but `new Date(year, month-1, day)` creates a local-time date. In timezones ahead of UTC (e.g. Bangladesh UTC+6), this caused the last day of the month to fall outside the week boundary, making weekly net profit lower than monthly net profit. Fixed by comparing `YYYY-MM-DD` date strings directly via `toDateInputValue`.

**Files:**
- `src/lib/calculations.ts` — Compare date strings instead of Date objects in `summarizeWeeks`
- `tests/calculations.test.mts` — Added regression test verifying weekly totals match monthly totals and last day of month is included

**Verified:** `npm test` 26/26 · `npm run typecheck` · `npm run lint` · `npm run build` — all pass.

## Git Status
Up to date as of 2026-12-31: `main` in sync with `origin/main`, working tree clean.
- `91b7e29` (2026-12-31) — Fix weekly summary missing last day of month (timezone bug)
- `c455061` (2026-12-31) — Add weekly performance review feature
- `ba02114` (2026-12-27) — Add profit percentage per trip
- `edd23cd` (2026-12-27) — Remove mobil from per-trip expense breakdown line
- `a0cd10e` (2026-12-27) — Make mobil expense prepaid / tracking-only (excluded from expenses)
- `dd83d0e` (2026-12-14) — Exclude prepaid Uber subscription from expenses (tracking only)
- `435ba52` (2026-12-14) — Show adjusted day totals in trip-table footer (expense deductions move net profit)
- `ec63131` (2026-12-14) — Add manual mobil and Uber subscription adjustments (same +/- editor as fuel)
- `baa9cc5` (2026-12-11) — Add manual net-profit adjustments via Net Profit card
- `83beceb` (2026-12-11) — Add avg trip value and manual per-day fuel adjustments with reasons
- Vercel auto-deploys on push to `main`.

## Available Scripts
- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript check
- `npm test` — Run calculation + input tests

## Key Context for Next Session
- Expense is now per-km: fuel **6/KM only** in expenses; mobil 0.5/KM and Uber subscription 0.5/KM are both prepaid — tracked/shown (`totalMobil`, `totalSubscription`) but **never** included in total expenses/net profit (§10).
- Dec 5 has a special ৳140 fuel credit (deducted from expenses, added to net profit); Dec 6 has a ৳145 previous-fuel carry-forward credit.
- Offline mode is active: service worker + localStorage cache + sync queue.
- Avg Trip Value = fare ÷ trips (daily card, monthly tile/history column, CSV). Manual per-day fuel adjustments: tap Total Expenses → Fuel row; signed amount + reason, stored in Supabase `expense_adjustments` (run migration `20261211000000_expense_adjustments.sql` first) with offline queue/cache. Applied after Dec 5/6 credits.
- Manual net-profit adjustments: tap Net Profit card; category `"profit"` in same table (run `20261212000000_profit_adjustments.sql` too) — moves net profit only, expenses unchanged (`totalProfitAdjustment`).
- Manual mobil + Uber subscription adjustments (§8–10, 2026-12-14): tap Total Expenses → Mobil/Uber subscription row; categories `"mobil"`/`"subscription"` (`totalMobilAdjustment`/`totalSubscriptionAdjustment`) — same table/offline queues, no new migration needed (existing check constraint already allows them). Mobil ± is now tracking-only (prepaid, §10) — moves `totalMobil`/`totalMobilAdjustment` but NOT expenses or net profit. Subscription ± is tracking-only. Trip-table footer/mobile totals also show adjusted day totals (§9).
- Profit percentage per trip (§11, 2026-12-27): each trip row in the daily trip table shows profit % = `(netProfit ÷ fare) × 100`, in the desktop table (new "Profit %" column), mobile cards, and footer totals. Zero-fare trips show `0%`.
- Hosting: Vercel free tier at `trip-calculator-alpha.vercel.app`. `NEXT_PUBLIC_SITE_URL` set in Vercel env vars; free uptime monitor (cron-job.org) pings `/dashboard` every 5 min with "treat redirects as success" enabled to prevent Supabase free-tier pausing.
- Supabase credentials are in `.env.local` (do not commit).