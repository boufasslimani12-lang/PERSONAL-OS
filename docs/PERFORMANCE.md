# Performance

## Where the time went (audit, 29 Nov 2026)
Measured with a production build against the local Supabase stack behind a proxy that adds **80 ms to every call**
(≈ one transatlantic round trip: the database is in `eu-west-1`, Vercel functions default to `iad1`).

Every server render ran up to five sequential waves of network calls:
1. the proxy checked the session with `auth.getUser()` (a call to Supabase Auth),
2. `requireUser()` checked it **again**,
3. profile + life areas (the dashboard read the profile 3× and life areas 2×),
4. the page's own queries,
5. on some pages a second, dependent batch (dashboard, fitness sets, career, habits, skills).

Each save also re-runs that chain via `router.refresh()`, so completing a habit took ~1.3 s before the UI changed.
Rendering itself was not the problem (worst INP 16 ms desktop, ≤ 56 ms on a 4× CPU-throttled phone).

## What changed
| Change | Effect |
|---|---|
| `getClaims()` instead of `getUser()` in `proxy.ts` and `requireUser()` | The session JWT is verified locally against the project's ES256 signing keys (key set cached per process): **2 fewer round trips per request**. RLS still verifies the same JWT on every query. With a legacy symmetric key it falls back to asking Auth. |
| `getProfile()` / `getLifeAreas()` request caches (`lib/server/`) | Profile and life areas read once per request, shared by layout, date context and pages. |
| Independent queries in one `Promise.all`; dependent batches folded into one query with `!inner` joins | Career, fitness, habits, skills and dashboard load in one wave after the profile. |
| `vercel.json` → `regions: ["dub1"]` | Server code runs next to the database (Dublin ↔ `eu-west-1`): each remaining round trip drops from ~80 ms to ~1–2 ms. **Takes effect on the next deploy.** |
| `experimental.staleTimes.dynamic = 30` | Revisiting a page within 30 s is served from the client router cache (instant). Any save calls `router.refresh()`, which clears it. |
| Optimistic habit and task toggles | The new state shows at once and stays until the server agrees; errors revert with a message; clicks during a save are queued (last click wins, writes never overlap). Recurring tasks wait for the server (they roll forward). |
| Recharts code-split (`components/charts.tsx`) | ~130 KB of charting code loads after the page is interactive, in a box of the final height (no layout shift). |
| No `backdrop-filter` on the mobile header, bottom nav and dialog backdrop | Removes a per-frame repaint while scrolling on phones. |

## Results (same 80 ms conditions, median of 3)
| | Before | After |
|---|---|---|
| Time to first byte, every page | 360–460 ms | 120–185 ms |
| LCP desktop / phone (4× CPU) | ~730 / ~850 ms | ~490 / ~600 ms |
| Sidebar click → page ready | 400–640 ms | ~330 ms (revisit: instant) |
| Save task → visible in list | 1 355 ms | 803 ms |
| Habit toggle → new state shown | 1 334 ms (phone 1 537) | 35 ms (phone 147) |
| Network calls per page | 7–20 | 2–15 |
| CLS | 0 | 0 |

In production the region change removes most of the remaining server wait as well. Browser → Supabase writes
are one round trip there (Supabase caches the CORS preflight for an hour).

## Rules for new code
- Use `requireUser()`, `getProfile()`, `getLifeAreas()`, `getDateContext()` — never query `profiles`/`life_areas` directly in a page.
- Start every independent query in one `Promise.all`. If a query needs another's ids, filter through the parent with
  `select("*, parent:parents!inner(col)").eq("parent.col", …)` instead of a second round trip.
- Import charts from `@/components/charts` (lazy), never from `recharts` directly.
- Toggle-style actions with a known outcome may be optimistic (see `HabitCheck`, `TaskCheck`); forms keep the
  spinner + disabled submit until the server confirms.

## How to re-measure
The scripts used are simple Playwright runs (navigation timing, LCP/CLS/INP observers, an in-page click→content timer)
against `next start`, with a latency proxy in front of `supabase start`. Point `NEXT_PUBLIC_SUPABASE_URL` at the proxy.
To exercise the production auth path locally, give the local stack an ES256 key
(`supabase gen signing-key --algorithm ES256`, `[auth] signing_keys_path`) — don't commit the key.
