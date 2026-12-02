# Admin page: specific errors, pause button colour, Karantina title (2026-11-27)

## Diagnosis
- The failing page is the LIVE site: GitHub Pages dashboard → `sistem-api-duca.onrender.com`. Commits up to
  e11b072 are on origin/main; the live dashboard bundle (published 18:09 UTC) already calls `/admin/me/coach-mode`.
- Locally (in-memory test server, never prod): as admin `POST /admin/me/coach-mode` = 200, `GET /admin/users?q=` = 200;
  no session = 401 with a code; non-admin = 403 `forbidden`; a route the server doesn't have = 404 with no code.
  `npm run build -w @sistem/server` (Render's build) passes.
- Why every failure looked the same: the admin API calls wrapped errors in `new Error(message)`, dropping the HTTP
  status; with no JSON message (a missing route, a network error) the screen fell back to "הפעולה לא הצליחה".
- Most likely cause of the failure itself: Render not yet running e11b072 (route missing → 404). Not checked against
  prod from here — see the Render steps below. The admin role is fine if the coach table loads (same check).

## Fix
- `packages/api-client` admin calls pass errors through unchanged.
- One mapper `features/admin/data/adminErrors.ts` (`adminErrorText`): no connection → 401 → 403 → 404 without a
  code → the server's message → the fallback. Used by: coach list load (`useLoad` got an optional `describeError`),
  coach actions, create coach, own coach mode, search, reset link, change email.
- "השהיה": no longer the danger variant; text in `--color-primary-deep` (cherry).
- Title "מאמנות": Karantina was already loaded (main.tsx), but `PageHeader` titles use the system heading face.
  New `isDisplayTitle` prop (display tokens, `--text-display-2xl`); only the admin page uses it.

## Render (verify / deploy)
1. dashboard.render.com → `sistem-api` → **Events**: the top "Deploy live" line shows the commit; it must be the
   newest server commit on main (e11b072 or later).
2. If it's older, or the last deploy failed: **Manual Deploy → Deploy latest commit**, then watch **Logs** until
   "Your service is live". If the build failed, the log shows why.
3. **Settings → Auto-Deploy** should be "On Commit".
4. **Environment**: `ADMIN_EMAIL` is set to your admin address (don't paste it anywhere else).
5. Reload the dashboard (hard reload — Pages caches ~10 min) and press the button again; any error now names its cause.

## Not covered
- The food bank section reuses the coach library's error handling (shared with coaches) — unchanged.
- In English, the display face (Barlow Condensed) isn't loaded in the dashboard; the title falls back to Rubik/system
  (same as the tour today).
