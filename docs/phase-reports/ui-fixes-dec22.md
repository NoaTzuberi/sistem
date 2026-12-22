# UI fixes — Dec 22 (logout confirm, "דגשים", workout name, end coaching, FODMAP, remember me)

## Summary
All 6 items are built in the mobile app (trainee + coach mode), the dashboard and the shared packages. No server or schema change.
Lint (oxlint + i18n + contrast audits), every build, the server tests (800) and the client tests (61, 7 of them new) pass. Checked in
headless Chrome against a throwaway in-memory database (never the real one): mobile 375 px, dashboard 1440 px, Hebrew.

| # | Item | What was done |
|---|---|---|
| 1 | Logout confirm | Every log out asks first. **Mobile**: ONE `components/common/LogoutSheet` (ConfirmSheet: pink "התנתקות" over a soft "ביטול"; Esc / scrim / × cancel) + `hooks/useLogout`, used by trainee Settings, Profile settings (the old inline confirm is gone), coach Profile, the waiting screen and the admin-only page (`LogoutButton`). **Dashboard**: `components/common/LogoutDialog` (ConfirmDialog) + `hooks/useLogout`, used by the sidebar and the admin bar. The words live once in `@sistem/shared` (`logoutConfirm`). |
| 2 | "דגשים" redesign | Rebuilt in both apps (old styles removed): a **sticky** attention-tint banner (radius 20, no border, no side bars) at the top of the dashboard builder, the coach-mode Workouts tab and the light-edit sheet. Header: alert tile (white, orange icon) · "דגשים ל<first name>" in Karantina 24 · count chip · chevron at the end. Items = white rows (radius 14) with a kind icon (injury = bandage in orange, recovery = heart, goal = target), a bold 13px label and her words at 15px, clamped to 2 lines + "עוד". `dir="auto"` on her text. Closed = one line "דגשים: …"; open by default (remembered per device); nothing when there are no items. A long list scrolls inside the banner (max 30vh). |
| 3 | Workout name field | A workout still called by its letter shows an **empty** soft field (#F5F3F6 token, radius 14, Karantina 28) with "שם האימון"; the letter stays only in the badge. While empty: suggestion chips (strength by its type first, then other strength ideas, max 6; cardio and external have their own 3). A chip fills the name in and saves it. Empty is still saved as the letter (the server requires a name), so nothing changes for the trainee. |
| 4 | End coaching | **⋯ menu**: the header card clips its content (`overflow: clip`), so `ActionMenu` now portals its menu to `<body>` (fixed, `--z-menu`) and places it under the button, or above it when there's no room, always inside the screen (`hooks/useAnchoredMenu`). Same fix for the builder's two ⋯ menus. **Drawer**: a separate "סיום ליווי" section after the links (soft cherry tint, cherry text, full width) → the same confirm dialog; on success the lists reload and the drawer closes; Esc closes only the question while it's open. New confirm wording in both apps (shared copy); the name is bidi-isolated so "Two?" no longer prints as "?Two". |
| 5 | FODMAP wording | The questionnaire option is now "רגישות למזונות שגורמים לנפיחות (FODMAP)" with "למשל: בצל, שום, קטניות, חיטה" inside the chip. The coach sees the same label everywhere (it comes from the shared labels). |
| 6 | Remember me | One compact row under the password on every login screen: a real (visually hidden) checkbox drawn as a 22px box (soft fill + 1.5px border; checked = pink with a white check that draws in over 160 ms) + "להישאר מחוברת", and "שכחתי סיסמה" on the end side. The separate forgot line / the "שכחתי" pill in the password field and the old toggle / checkbox are gone. 20px to the button. On by default. |

## Decisions / deviations (please confirm)
- **"שכחתי סיסמה" color**: Neon Pink text at 14px is under 4.5:1 on both cards (white and the pink glass), so the link uses the darker contrast-safe pink token (`--solid-pink`, #d4005c), not cherry. The checked box is Neon Pink as asked.
- **Suggestion chips**: cardio and external show 3 chips (only the 3 you gave); strength shows 6. I didn't invent more names.
- **FODMAP helper in the coach's view**: the coach sees the new label, not the helper line (it's for the trainee choosing). The food-bank tag "עתיר FODMAP" (a food property, not a questionnaire answer) is unchanged.
- **"דגשים" label "פציעות"**: the injuries row is labelled "פציעות" (your wording). The recovery row is still "התאוששות" ("יש לי פציעה או מגבלה"), so a trainee with an injury shows both rows.
- **Collapsed state** is remembered per device (as before); default open.

## Copy (DRAFT — he primary, en)
| Where | he | en |
|---|---|---|
| Logout confirm title | להתנתק מהחשבון? | Log out of your account? |
| Logout confirm text | אפשר להתחבר שוב בכל רגע. | You can sign back in any time. |
| Logout buttons | התנתקות / ביטול | Log out / Cancel |
| Highlights title | דגשים ל{name} | Key notes for {name} |
| Highlights collapsed | דגשים: {items} | Key notes: {items} |
| Highlights count | דגש אחד / 2 דגשים / {count} דגשים | 1 key note / {count} key notes |
| Highlights more / injuries label | עוד / פציעות | More / Injuries |
| Workout name placeholder | שם האימון | Workout name |
| Chips — full body | גוף מלא · גוף מלא – דגש ישבן · גוף מלא – דגש גב | Full body · Full body – glute focus · Full body – back focus |
| Chips — upper / lower | פלג גוף עליון · רגליים וישבן | Upper body · Legs & glutes |
| Chips — push / pull / legs | דחיפה · משיכה · רגליים | Push · Pull · Legs |
| Chips — cardio | ריצה קלה · אינטרוולים · הליכה מהירה | Easy run · Intervals · Brisk walk |
| Chips — external | פילאטיס · יוגה · סטודיו | Pilates · Yoga · Studio |
| End coaching button | סיום ליווי | End coaching |
| End coaching title | לסיים את הליווי עם {name}? | End coaching with {name}? |
| End coaching text | {name} תעבור לארכיון ותמשיך להשתמש באפליקציה בלי מאמנת. אפשר לחדש את הליווי בהזמנה חדשה. | {name} moves to your archive and keeps using the app without a coach. You can coach her again with a new invite. |
| End coaching buttons | כן, לסיים / לא, ביטול | Yes, end it / No, cancel |
| FODMAP option | רגישות למזונות שגורמים לנפיחות (FODMAP) | Sensitive to foods that cause bloating (FODMAP) |
| FODMAP helper | למשל: בצל, שום, קטניות, חיטה | e.g. onion, garlic, legumes, wheat |
| Remember me | להישאר מחוברת | Keep me signed in |
| Forgot link | שכחתי סיסמה | Forgot password? |

Removed: "זכור אותי" + its 90-day hint, the "שכחתי" pill, "אין דגשים מהשאלון." and "חשוב".

## Files changed
- **Added**: `apps/mobile/src/components/common/LogoutSheet/LogoutSheet.tsx` (moved from profile), `apps/mobile/src/hooks/useLogout.ts`,
  `apps/mobile/src/features/auth/components/RememberMeRow/*`, `apps/mobile/src/features/coach/components/HighlightRow/*`,
  `apps/dashboard/src/components/common/LogoutDialog/LogoutDialog.tsx`, `apps/dashboard/src/hooks/{useLogout,useAnchoredMenu}.ts`,
  `apps/dashboard/src/features/auth/components/RememberMeRow/*`, `apps/dashboard/src/features/planBuilder/components/{HighlightRow,WorkoutNameField}/*`,
  `apps/dashboard/src/features/planBuilder/data/workoutNameSuggestions.ts`, `apps/dashboard/src/features/trainees/components/EndCoachingSection/*`,
  `apps/dashboard/src/features/trainees/hooks/useDrawerEndCoaching.ts`, `packages/shared/src/hooks/useLineClamp.ts`, `scripts/coach-ui-dec22.test.ts`.
- **Deleted**: `apps/mobile/src/features/profile/components/LogoutSheet/LogoutSheet.tsx`, `apps/mobile/src/features/auth/components/RememberMeField/*`,
  `apps/mobile/src/features/auth/pages/Login/Login.css` (only held the removed pill).
- **Modified**: shared copy + `traineeHighlights.ts` (item `kind`, `highlightsSummary`, `firstNameOf`) + index; tokens (`base/elevation.css` `--z-menu`;
  `domains/coach.css` highlights + end-coaching; `domains/auth.css` remember row; `domains/dashboard.css` workout name field — all point at existing
  colors, no new hex); dashboard `ActionMenu`, `iconPaths` (bandage), Sidebar, CoachesPage, Login, copy, planBuilder (PlanEditor, WorkoutHero,
  BuilderHeader.css, ExternalWorkoutCard, TraineeHighlights, useWorkoutTitle, copy), trainees (TraineeQuickView, TraineeDetailPage); mobile LogoutButton,
  auth Login + copy, coach (EndCoachingSheet, PlanQuickEditSheet, TraineeHighlights, TraineeWorkouts, CoachProfilePage, TraineeDetailPage), onboarding
  (SelectableChip, PreferenceItemsField, NutritionPreferencesStep), profile (ProfileSettings, SettingsPage, copy); `vitest.i18n.config.mts`.

## Dependencies
None added or removed.

## How to test
- `npm run lint`, `npm test`, `npm run build` — all pass. One full `npm test` run had a single server test fail that passed in the three runs after
  (no server code changed here; looks flaky — I didn't chase it).
- Manual:
  1. Log out from trainee Settings, Profile, coach Profile, the waiting screen and the dashboard sidebar: each asks first; Esc / outside tap cancel.
  2. Dashboard → a trainee with questionnaire injuries → build a plan: the banner stays on top while scrolling; collapse it → one line. Coach mode → the
     trainee → Workouts tab and "תוכנית" (light edit): same banner.
  3. Builder → "+ אימון" → strength / cardio / external: the name field is empty with chips; a chip fills it in; typing hides them.
  4. Trainee page → ⋯: "סיום ליווי" shows over everything (also on a short window it opens upward). Trainees → a row → drawer → scroll down → "סיום ליווי".
  5. Questionnaire → "תזונה ומטרה" → "רגישויות ואלרגיות": the FODMAP chip with its helper line.
  6. Login (app + dashboard): the row under the password; Tab to the box, Space toggles it.
- Screenshots (scratchpad, not committed): `/private/tmp/claude-501/-Users-noatz-Desktop-FullStack-MyProjects-Sistems/3269b7d7-4146-411b-bce6-57f1e35c607f/scratchpad/shots/`
  — `before-*.png` / `after-*.png` (login, builder, builder-scrolled, new-workout, header-menu, drawer-bottom, end dialog, logout sheets, coach highlights,
  FODMAP).

## Known issues / TODOs
- The dashboard's logout dialog icon (a shared ConfirmDialog tile) isn't mirrored in Hebrew; the app's sheet is. Small, left as is.
- Confirm the decisions above (link color, 3 chips for cardio / external, helper not shown to the coach).

## Suggested commits
1. `feat(coach): sticky "דגשים" banner, workout name field with suggestions, ⋯ menu above everything, end coaching in the drawer` — packages/shared,
   packages/tokens, dashboard ActionMenu / iconPaths / useAnchoredMenu / planBuilder / trainees, mobile coach components + TraineeDetailPage, the new test.
2. `feat(ui): logout asks first, compact remember-me row, FODMAP wording` — mobile + dashboard logout, auth login screens, onboarding chips, profile,
   coach Profile, dashboard copy.
3. `docs: Dec 22 UI fixes report`.

```
git add -A -- packages/shared packages/tokens scripts/coach-ui-dec22.test.ts vitest.i18n.config.mts apps/dashboard/src/components/common/ActionMenu apps/dashboard/src/components/common/Icon/iconPaths.ts apps/dashboard/src/hooks/useAnchoredMenu.ts apps/dashboard/src/features/planBuilder apps/dashboard/src/features/trainees apps/mobile/src/features/coach/components apps/mobile/src/features/coach/pages/TraineeDetailPage && git commit -m "feat(coach): sticky דגשים banner, workout name field with suggestions, ⋯ menu above everything, end coaching in the drawer"
git add -A -- apps/mobile/src/components/common/LogoutButton apps/mobile/src/components/common/LogoutSheet apps/mobile/src/hooks/useLogout.ts apps/mobile/src/features/auth apps/mobile/src/features/onboarding apps/mobile/src/features/profile apps/mobile/src/features/coach/pages/CoachProfilePage apps/dashboard/src/components/common/LogoutDialog apps/dashboard/src/hooks/useLogout.ts apps/dashboard/src/components/layout/Sidebar apps/dashboard/src/features/admin apps/dashboard/src/features/auth apps/dashboard/src/copy && git commit -m "feat(ui): logout asks first, compact remember-me row, FODMAP wording"
git add -A -- docs/phase-reports/ui-fixes-dec22.md && git commit -m "docs: Dec 22 UI fixes report"
```
