# Trip Calculator — Development Recap

## Overview
Production-ready ride-sharing income/expense tracker for Bangladesh (BDT/KM). Next.js 16 App Router, Tailwind 4, Supabase Auth + RLS.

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

## Git Status
All changes committed and pushed to `origin/main`. Vercel auto-deploys on push.

## Available Scripts
- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript check
- `npm test` — Run calculation + input tests

## Key Context for Next Session
- Expense is now per-km: fuel 6 + mobil 0.5 + subscription 0.5 = 7tk/KM.
- Dec 5 has a special ৳140 fuel credit (deducted from expenses, added to net profit); Dec 6 has a ৳145 previous-fuel carry-forward credit.
- Offline mode is active: service worker + localStorage cache + sync queue.
- Supabase credentials are in `.env.local` (do not commit).