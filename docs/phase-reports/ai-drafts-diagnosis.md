# AI plan drafts: diagnosis + clear errors (2026-12-02)

## Diagnosis
- **Dev works.** As coach@sistem.dev on the local server: `POST /api/coach/trainees/:id/ai-recommendations` → 202,
  the draft → `ready` after ~70 s. The 15 most recent drafts in the dev DB are all `ready` (read-only check).
- **Provider:** the key is valid (ListModels 200). `gemini-3.8-flash` (main) and `gemini-3.5-flash-lite` (fallback) are
  both current. Today the main model answers **503 UNAVAILABLE "high demand"**, so every draft waits out 3 retries and
  then lands on the fallback model, which is slow but works. No quota or billing errors.
- **Env (names only):** GEMINI_API_KEY and VOYAGE_API_KEY are set in `apps/server/.env`; AI_MODEL / AI_FALLBACK_MODEL are not
  set (the defaults are used).
- **Production = off by design.** `render.yaml` sets `NODE_ENV=production` and `AI_PAID_TIER="false"` (since the Blueprint,
  13 Oct). With that, `aiUnavailableReason()` refuses: `POST` → 503 `ai_off_in_production`, and the onboarding drafts never
  start. PRD §14: no real trainee data on the free tier. This is the most likely "stopped working" on the live site.
- **Our side:** the rate limiter covers only auth / join / messages / account deletion, not AI. Security headers don't
  affect the outbound call. Mobile coach mode never calls the AI: its AI option points to the dashboard.
- **Silent failures found:**
  1. `AI_CONFIG.staleAfterMs` was never used. A hung run stayed "running" forever: the screen polled forever and every new
     start got 409 "already running".
  2. A provider timeout (180 s) counted as `network` and was retried on the same model, up to 4 × 180 s before the fallback.
  3. The two-step "תוכנית חדשה" flow: the AI card is disabled without a ready draft, with "עדיין אין טיוטת AI" even when the
     AI is off or the last run failed. The empty-week AI button then opens it on "מאפס" without saying why.
  4. A failed start lost its HTTP status in the API client (only the text survived).

## Fix
- Server:
  - New provider code `timeout`. It goes straight to the fallback model, with no retry on the same model.
  - `expireStaleRecommendations` runs on `latest` and before a start: a run older than `staleAfterMs` (10 min) →
    `failed` / `timeout` (`ai_timed_out`).
- api-client `generateAiRecommendation` passes errors through.
- Dashboard: one mapper, `aiDraft/data/aiDraftErrors.ts`; `useLatestAiDraft` returns `problem` (one line).
  - Provider / quota / AI off → "יצירת טיוטת AI לא זמינה כרגע. אפשר להתחיל מאפס או לשכפל תוכנית".
  - timeout / interrupted → "זה לוקח יותר מדי זמן, נסי שוב".
  - Otherwise the server's reason (e.g. too few exercises).
  - Shown in: the AI card, the AI sheet (plans page and builder), the nutrition AI box, the new-plan popover's AI hint
    and the empty-week AI button.
- Tests: provider timeout → fallback; a hung draft → `timeout`, and a new start is accepted.

## Turning it on in production (owner decision — PRD §14)
1. Google AI Studio (aistudio.google.com) → API keys → the project of the production key → **Set up billing** (paid
   tier: Google does not use the data for training). Check the project's rate limits under "Usage".
2. Render → `sistem-api` → **Environment**: check `GEMINI_API_KEY` is set (that project's key); set `AI_PAID_TIER` to `true`.
   Also update `render.yaml` (`AI_PAID_TIER` value) so a Blueprint sync doesn't put it back. Save → it redeploys.
3. Optional, if the main model stays overloaded: `AI_MODEL` = a model from ListModels (e.g. `gemini-3.5-flash`).

## Checking production (Render)
Render → `sistem-api` → **Logs**, search:
- `ai_off_in_production` / `503` on `ai-recommendations` → AI is off (step 2 above).
- `[ai]` → `gemini-… failed (unavailable|quota_exhausted|rate_limited|timeout|auth)`: the provider's reason per model.
- `auth` = wrong / revoked key; `quota_exhausted` = daily quota (billing); `unavailable` = Google overloaded (temporary).
**Environment** tab: the variable names above (never paste the values anywhere).
