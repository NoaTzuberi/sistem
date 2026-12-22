# Quick wins batch — Dec 22 meeting (2026-12-22)

## Summary
All 10 items built in the server, both apps and the shared packages. Server tests: 800 pass (12 new). The copy parity test, lint, the i18n / contrast audits and every build also pass. Checked in headless Chrome against a throwaway in-memory database
(never the real one): mobile 320 / 360 / 375 px, dashboard 1440 px.

| # | Item | What was done |
|---|---|---|
| 1 | Pink splash on every wait | Every page-level "טוען…", spinner, skeleton or blank first load now renders `SplashScreen` (list below), plus the mode switch. In-card / tab / sheet loaders stay. Checked with a throttled network (2.5 s latency). The apps have no lazy routes / Suspense. |
| 2 | Remember me | Refresh token (see "How remember-me works"). "זכור אותי" checkbox on the mobile login, on by default; the dashboard's hidden switch is now on and wired. Sign-up is remembered. |
| 3 | Workout names only | No workout is numbered. The builder's default name is the place's letter ("A", not "אימון 1"). Old saved names ("אימון 2", "Workout 3", "אימון ראשון/שני/…") are shown as their letter by every API (`plans/workoutTitle.ts`). Plan issue labels use the letter. |
| 4 | Separate note per workout (bug) | The server and the builder's state already stored one note per workout. The bug was the layout: the plan-wide "הערות התוכנית" box sat under the open workout, so it looked like that workout's note and showed the same text on every tab. Each workout now has its own always-visible "הערה לאימון הזה" field. The plan-wide box is renamed "הערה לכל השבוע" with a line saying it shows on Home. The trainee view already reads the per-workout note. |
| 5 | Weight input | The kg column is never narrower than its number (min 5 characters: "102.5"). Smaller ± buttons and gaps under 400 px. 6+ characters step the font down a size. Numeric (decimal) keypad unchanged. Measured: no clipping at 320 / 360 / 375. |
| 6 | Progress per set | Already one segment per set: 4 + 3 sets show 7 segments (screenshot). No change. |
| 7 | "דגשים" card | Collapsible card at the top of the dashboard plan builder, of the coach-mode Workouts tab and of the light-edit sheet. It shows injuries / limitations and flags first (Cherry rule), then goals, experience and exercise notes. The open/closed state is remembered per device. The logic is in `@sistem/shared` `buildTraineeHighlights`. |
| 8 | External workout | New workout kind `external` (title + day + note, no exercises). The dashboard "+ אימון" menu has "אימון חיצוני". The trainee opens its page and taps "סימון כבוצע" (creates a completed log without sets), with "ביטול הסימון" this week. It never starts a session or becomes "next workout". |
| 9 | Calories per portion | "עד X קלוריות למנה" above the protein / carb / fat / snack cells in the dashboard nutrition builder, from the coach's config (150 / 120 / 90 / snack 150). Nothing is missing in our data; vegetables have no value, so they show none. **Not on trainee screens**: PRD §5.6 says "calorie numbers are not on the trainee screens". Needs your decision. |
| 10 | Coach deletes past trainees | "מחיקה מהארכיון" on the archived trainee page in both apps, with a Cherry confirm. `DELETE /api/coach/archive/:traineeId`, checked on the server (only her own ended trainee; 404 for live or other coaches' trainees, 403 for trainees). Details below. |

## How remember-me works (item 2)
- **Not an httpOnly cookie.** The Capacitor app and the API are on different origins, and WebViews (iOS especially) block third-party cookies. The existing mechanism is extended instead.
- Login / sign-up with `remember: true` also returns a random **refresh token**. Only its SHA-256 hash is stored (`RefreshToken` collection, TTL index).
- It is valid for 90 days from the **last** use. Every app open calls `POST /api/auth/refresh`, which rotates the token (the old one stops working) and restarts the 90 days.
- On a 401 during use, the API client refreshes once and repeats the request.
- **Logout** (`POST /auth/logout`) deletes it. A **password reset / set-password** deletes all of hers and raises `sessionVersion`. **Account deletion** deletes all of hers.
- Checkbox off = the session token in `sessionStorage` only (gone when the app / tab closes).
- The app no longer signs her out when `/auth/me` fails because of a network or 5xx error. Only a 401 does (the known issue from the splash report).
- Found in the browser check and fixed: two refreshes at once (React's dev double effect, two quick reloads) raced on the single-use token. Startup now shares one refresh.

## Archive delete — what goes, what stays (item 10)
- Goes (coach-side only): the coaching is marked `coachRemovedAt`, so it leaves her archive and every archive read 404s. Also deleted: unpublished drafts of that coaching (and multi-week groups left empty), the nutrition working copy, AI drafts, and the coach's own notifications about her.
- Stays: the trainee's account, questionnaire, body data and photos, her workout logs, the plans she was sent, and messages.
- The Coaching row itself is kept (flagged, not deleted) because the trainee's own history reads her past plans / logs through it. If you want full deletion of the published plans and logs too, say so. It would also remove them from her history.

## Copy (DRAFT — he primary, en)
| Where | he | en |
|---|---|---|
| Login checkbox | זכור אותי | Remember me |
| Login hint | תישארי מחוברת 90 יום מהשימוש האחרון | Stay signed in for 90 days from your last visit |
| Server: refresh refused | ההתחברות הסתיימה. צריך להתחבר שוב. | Your session ended. Please sign in again. |
| Builder: workout note label | הערה לאימון הזה | Note for this workout |
| Builder: workout note hint | המתאמנת רואה אותה רק באימון הזה | She sees it only in this workout |
| Builder: plan note label | הערה לכל השבוע | Note for the whole week |
| Builder: plan note hint | מופיעה למתאמנת בעמוד הבית, לא בתוך אימון. הערה לאימון מסוים נכתבת בתוך האימון. | Shown on her Home screen, not inside a workout. A note for one workout goes inside that workout. |
| Add menu | אימון חיצוני / רק שם, יום והערה. למשל פילאטיס בסטודיו | External workout / Just a name, day and note, e.g. a studio Pilates class |
| External: name hint | למשל: פילאטיס בסטודיו | e.g. Studio Pilates |
| External: builder line | בלי תרגילים. המתאמנת רואה את השם, היום וההערה, ומסמנת שביצעה. | No exercises. She sees the name, day and note, and marks it done. |
| External: tab / chip | חיצוני / אימון חיצוני | External / External workout |
| Trainee: buttons | סימון כבוצע / בוצע ✓ / ביטול הסימון | Mark as done / Done ✓ / Undo |
| Trainee: line | אימון מחוץ לאפליקציה. אחרי שעשית אותו, מסמנים כאן שבוצע. | A workout outside the app. Once you’ve done it, mark it here. |
| Trainee: not yet / error | אפשר לסמן כשהשבוע שלו מתחיל. / לא הצלחנו לשמור. נסי שוב. | You can mark it once its week starts. / Couldn’t save. Try again. |
| Highlights | דגשים · חשוב · הצגת הדגשים · הסתרת הדגשים · אין דגשים מהשאלון. | Key notes · Important · Show key notes · Hide key notes · No key notes from the questionnaire. |
| Portion cap | עד {kcal} קלוריות למנה | Up to {kcal} kcal per portion |
| Archive delete | מחיקה מהארכיון · למחוק את {name} מהארכיון? · מחיקה · ביטול | Delete from archive · Delete {name} from your archive? · Delete · Cancel |
| Archive delete text | היא תיעלם מהארכיון שלך, יחד עם הטיוטות, טיוטות ה־AI ותוכנית התזונה שבעבודה. החשבון שלה והנתונים שלה נשארים אצלה. אי אפשר לבטל. | She disappears from your archive, along with drafts, AI drafts and the nutrition plan in progress. Her account and her own data stay with her. This can’t be undone. |
| Archive delete error | המחיקה לא הצליחה. נסי שוב. | Couldn’t delete. Try again. |
| Plan issue label | אימון {letter} | Workout {letter} |

## Splash — screens switched (item 1)
- Mobile: Home, Workouts, workout page, log page, summary, session, cardio detail / run / own builder, achievements, nutrition, onboarding step load, join, coach confirm (first run), profile weight / measurements / log / photos / photo day / compare / questionnaire. Coach mode: Today, To-do, Activity, Inbox, Messages, Trainees (+archive), trainee page, archived trainee. The mode switch shows the splash while switching.
- Dashboard: Overview, Stats, Trainees (+archive), trainee page, archived trainee, plan builder, nutrition builder.
- Kept small (in-card / tab / sheet): profile cards, coach-mode tabs, dashboard tab panels, library / AI sheets, notifications panel. The `Skeleton` layouts overview / cards / rows / profile are now unused (only `panel` is still used).

## Dependencies
None added or removed.

## How to test
- `npm run lint`, `npm test`, `npm run build`. All pass. If a build fails with `ENOTEMPTY … dist/assets`, run it again (a file-system race, not code).
- New tests: `auth/__tests__/rememberMe.test.ts`, `workoutLogs/__tests__/externalWorkout.test.ts`, `plans/__tests__/workoutTitle.test.ts`, archive delete in `coach/__tests__/coachArchive.test.ts`.
- Manual:
  1. Log in with "זכור אותי", close the tab, reopen: you land straight in. Log out, then reopen: you get the login screen.
  2. DevTools → throttle "Slow 3G" → open any screen: you see the pink splash.
  3. In the builder: write a note in workout A, switch to B: B's note is empty.
  4. Add "אימון חיצוני", publish. As the trainee: open it → "סימון כבוצע".
  5. In the player at 360 px: type 102.25.
  6. Archive → trainee → "מחיקה מהארכיון".
- Screenshots (scratchpad, not committed): `/private/tmp/claude-501/-Users-noatz-Desktop-FullStack-MyProjects-Sistems/d4ab3b36-bb52-45a6-ba94-190552fea0d3/scratchpad/shots/`

## Known issues / TODOs
- **Decision needed (item 9):** should trainees also see "עד X קלוריות למנה"? PRD §5.6 forbids calorie numbers on trainee screens, so it is coach-only for now.
- **Decision (item 10):** keep the soft removal described above, or delete published plans and logs too?
- The literal ordinals "אימון ראשון/שני/שלישי" are not in the code. They can only come from saved data (or an AI title), so they are mapped to letters on read. Day chips like "יום ראשון" are weekdays and stay.
- Archive delete: coach stats still count a removed coaching's past workouts. Tell me if they should be left out.
- Refresh tokens live in localStorage. Phase 5b (Capacitor) should move them to native secure storage.
- The calorie caption is on the daily portion tiles, not on each meal's small steppers.
- Not checked on a real iPhone.

## Suggested commits
1. `feat(auth): remember me — rotating 90-day refresh tokens, logout / reset revoke them`
2. `feat(plans): external workouts (title only) the trainee marks done`
3. `fix(plans): workouts shown by name or letter, never numbered`
4. `fix(builder): one visible note per workout; the plan note is labelled for the whole week`
5. `feat(coach): "דגשים" card while building plans (dashboard + coach mode)`
6. `feat(coach): delete an ended trainee from the coach's archive`
7. `feat(ui): pink splash on every full-screen wait; full weight number in the player; portion calorie cap in the builder`
8. `docs: quick wins report (Dec 22)`

```
git add -A -- apps/server/src/features/auth apps/server/src/features/account/account.service.ts apps/server/src/middleware/rateLimit.middleware.ts apps/server/src/i18n/locales packages/types/src/index.ts packages/api-client/src/authApi.ts packages/api-client/src/createApiClient.ts apps/mobile/src/services/auth apps/mobile/src/services/api/apiClient.ts apps/mobile/src/features/auth apps/dashboard/src/services/auth apps/dashboard/src/services/api/apiClient.ts apps/dashboard/src/features/auth apps/dashboard/src/copy && git commit -m "feat(auth): remember me — rotating 90-day refresh tokens, logout / reset revoke them"
git add -A -- packages/types/src/cardio.ts apps/server/src/features/plans/plan.constants.ts apps/server/src/features/plans/plan.validation.ts apps/server/src/features/plans/planDraftContent.ts apps/server/src/features/plans/planStatus.ts apps/server/src/features/workoutLogs packages/shared/src/planPayload.ts packages/api-client/src/traineeApi.ts apps/mobile/src/services/workoutLogs apps/mobile/src/features/workouts apps/mobile/src/features/home/components/WeekDayDetail apps/mobile/src/features/coach/components/PlanCard apps/dashboard/src/features/planBuilder/components/ExternalWorkoutCard apps/dashboard/src/features/planBuilder/components/AddWorkoutMenu apps/dashboard/src/features/trainees/components/CalendarWorkout apps/dashboard/src/styles/globals.css && git commit -m "feat(plans): external workouts (title only) the trainee marks done"
git add -A -- apps/server/src/features/plans/workoutTitle.ts apps/server/src/features/plans/__tests__/workoutTitle.test.ts apps/server/src/features/plans/plan.service.ts apps/server/src/features/coach/coachActivity.service.ts apps/server/src/features/coach/coachStats.service.ts apps/server/src/features/notifications/notification.listeners.ts packages/shared/src/planIssues.ts && git commit -m "fix(plans): workouts shown by name or letter, never numbered"
git add -A -- apps/dashboard/src/features/planBuilder/planDraft.ts apps/dashboard/src/features/planBuilder/types.ts apps/dashboard/src/features/planBuilder/hooks/usePlanWorkouts.ts apps/dashboard/src/features/planBuilder/components/WorkoutHero apps/dashboard/src/features/planBuilder/components/WorkoutCard apps/dashboard/src/features/planBuilder/components/CardioWorkoutCard apps/dashboard/src/features/planBuilder/components/WorkoutTabs apps/dashboard/src/features/planBuilder/copy && git commit -m "fix(builder): one visible note per workout; the plan note is labelled for the whole week"
git add -A -- packages/shared/src/traineeHighlights.ts packages/shared/src/index.ts apps/dashboard/src/features/planBuilder/components/TraineeHighlights apps/dashboard/src/features/planBuilder/hooks/useHighlightsOpen.ts apps/dashboard/src/features/planBuilder/components/PlanEditor apps/dashboard/src/features/planBuilder/pages/PlanBuilderPage apps/mobile/src/features/coach/components/TraineeHighlights apps/mobile/src/features/coach/hooks/useHighlightsOpen.ts apps/mobile/src/features/coach/components/TraineeWorkouts apps/mobile/src/features/coach/components/PlanQuickEditSheet && git commit -m "feat(coach): \"דגשים\" card while building plans (dashboard + coach mode)"
git add -A -- apps/server/src/features/coachings/coaching.model.ts apps/server/src/middleware/coachTrainee.middleware.ts apps/server/src/features/coach/coachArchive.service.ts apps/server/src/features/coach/coachArchive.controller.ts apps/server/src/features/coach/coach.routes.ts apps/server/src/features/coach/__tests__/coachArchive.test.ts packages/api-client/src/coachApi.ts packages/shared/src/copy apps/mobile/src/services/coach apps/mobile/src/features/coach/hooks/useRemoveArchivedTrainee.ts apps/mobile/src/features/coach/components/RemoveArchivedSheet apps/mobile/src/features/coach/pages/ArchivedTraineePage apps/dashboard/src/services/coach apps/dashboard/src/features/trainees/hooks apps/dashboard/src/features/trainees/pages/ArchivedTraineePage && git commit -m "feat(coach): delete an ended trainee from the coach's archive"
git add -A -- apps/mobile/src apps/dashboard/src && git commit -m "feat(ui): pink splash on every full-screen wait; full weight number in the player; portion calorie cap in the builder"
git add -A -- docs/phase-reports/quick-wins-dec22.md && git commit -m "docs: quick wins report (Dec 22)"
```
