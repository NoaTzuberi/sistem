# Branded loading screen (splash) — both apps (2026-12-02)

## Summary
The white "טוען…" / spinner / blank screens during app start are replaced by one branded splash: the full pink
stage (gradient + grain), the Sistem mark breathing (scale 1 → 1.04, opacity 0.9 → 1, 1.6 s each way), a 64 px
white shimmer bar. After 6 s: "מעירים את השרת… עוד רגע"; after 30 s: "משהו לא נטען. נסי לרענן" + a "רענון" pill
(reloads). Reduced motion = still mark, parked shimmer.

Two layers, same look:
1. **Inline in each `index.html`** (shows on first paint, before JS): inline `<style>` (hex values point to the
   tokens), `html.is-booting` = bottom pink, `<meta id="boot-theme-color">` = top pink. The mark is the existing
   file, referenced by path (Vite hashes it in the build; a dev-only `transformIndexHtml` step in each
   `vite.config.ts` points it to `/@fs/`). `useBootSplashDismiss` (in `App.tsx`) fades it out (200 ms) after
   React's first commit and removes the class + meta.
2. **`SplashScreen`** (`components/common/SplashScreen`, mobile + dashboard mirror): used by mobile
   `ProtectedRoute` (was a spinner) and `RootRedirect` (was blank), dashboard `RequireRole` (was "טוען…").
   Mobile edges via `useDocumentSurface('stage')`; dashboard via `html:has(.splash-screen)`.

Shared: `@sistem/shared` `useSplashStage` (`SPLASH_TIMING`), `useBootSplashDismiss`, copy `sharedCopy.splash`
(owner's Hebrew; English DRAFT). Tokens: `packages/tokens/components/splash.css` (new).

## Not changed
- Page-level loaders inside a screen (StateMessage "טוען…" in tabs, sheets, cards) and the workout session's own
  loading line (its own wording) — not full-screen app loads. The apps have no lazy routes / Suspense.
- Known issue (existing): if `/auth/me` FAILS (not just slow) both AuthContexts clear the token, so a server
  error during wake-up signs her out. Worth a follow-up (keep the token on network / 5xx errors).

## How to test
- `npm run build`, `npm run lint`, `npm test` (pass). `npm run check:tokens` lists only the 15 added splash tokens.
- Checked locally in Chrome with a stub API that never answers: boot layer, React splash, 6 s line, 30 s state;
  the boot splash is removed and only one theme-color remains.
- Not checked by me: the live site with a cold Render server, and iPhone Safari edges — after deploy, open the
  dashboard / app with a sleeping server, refresh, and look at the top and bottom edges on an iPhone.
