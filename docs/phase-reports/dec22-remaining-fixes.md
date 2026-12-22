# Remaining fixes — Dec 22 (AI on production, waking server, halal, her own activities, slide arrow, calories per portion, workout player)

## Summary
All 7 items are built (server, both apps, shared packages). Lint (oxlint + i18n + contrast audits), every build, the server
tests (829, 26 new) and the client tests (79, 17 new) pass. Checked in headless Chrome (375 px mobile, 1440 px dashboard,
Hebrew) against a throwaway in-memory database. The real `.env` and the real databases were never read or touched. The
"before" shots come from `git archive HEAD` (read-only).
Screenshots: **`docs/phase-reports/screens-dec22/`** (`before-*` / `after-*`, 34 files).

| # | Item | What was done |
|---|---|---|
| 1 | AI bad_request on prod | Every provider failure now logs **one sanitized line**: `[ai] <model> failed (<code>): <HTTP> <GOOGLE_STATUS>: <Google's message>`, max 200 characters. It never contains the key, the prompt or trainee data (`features/ai/providerErrorText.ts`). The same text goes into the fallback warning. The runner no longer prints the whole error object. **Admins** get `error.technical` and see a closed **"פרטים טכניים"** box on a failed draft (AI card, AI sheet, nutrition AI box). Coaches still see only the friendly line. Fixes from reading the code: a 400 `API_KEY_INVALID` is now `auth` (no pointless fallback); `thinkingLevel` is sent only to Gemini 3+ models (a 2.x `AI_MODEL` answers 400); `models/…` names are accepted. |
| 2 | Waking server | New `@sistem/api-client` `wakeRetry.ts` + `sessionRestore.ts`, used by both AuthContexts. If there is no answer, a 5xx, a 408 or a 429, the session is kept, the splash says "מעירים את השרת… עוד רגע", and it retries with backoff (1 s, 2, 4, 8, 8…) for up to 60 s. After that the splash shows its "רענון" state and the session is still kept. She is signed out **only on a 401** (also a revoked refresh token). The 401 → refresh interceptor no longer signs her out when the refresh just couldn't reach the server. Same in the dashboard. 12 tests. |
| 3 | Halal removed | Removed from the onboarding options (= Settings / edit questionnaire, same form), the type, the server enum / validation / tag rules, the server messages and the shared labels. Old answers are dropped when read, everywhere (`toPublicNutritionPreferences`); no migration. A new save with halal → 400. The Mongo schema still accepts the stored value, so an old document never blocks a save. |
| 4 | Her own activities | See below. |
| 5 | Slide-to-start arrow | The knob now shows a direction arrow with `flip-rtl` (left in Hebrew, right in English), not a play triangle. Audit of every arrow / chevron: see "RTL fixes". |
| 6 | Calories per portion | Coach toggle **"להציג למתאמנת קלוריות למנה"** (off by default) under the mode cards in the nutrition builder, with a hint line. It is saved per plan and copied into each published version, and counts as a change. On → the trainee sees **"עד X קלוריות למנה"** above each group's cells (the caps published with that version). Off → the field is **not sent at all**, so her view carries no calorie data. PRD updated. |
| 7 | Workout player | **Progress by exercise**: one segment per exercise (a superset counts once), filling from the reading start by the share of its sets done. Done = white, the rest = white 30%. The header says only "תרגיל N מתוך M". The finish button says only "סיום אימון". **Rest**: the default is 45″ when the coach set none (her Settings value replaces the 45″). A coach's 0 still means no rest. Rest sheet: **−15″ / ring / +15″** (15″–5′) and **"לשמור לתרגיל הזה"**. Settings: **"זמן מנוחה ברירת מחדל"** (− 1:00 +, 15″ steps), saved on her account. **Centered numbers**: a global Hebrew rule (`text-align: end` on numeric inputs) was beating the stepper's `center`. The stepper is now a grid (two fixed button columns + a centered value, tabular numbers). The header labels and the rows share ONE fixed column template (`--wp-set-columns`), so "ק״ג" / "חזרות" sit over the value centers at 360 and 430 px (shots `*-player-sets-360/430`). |

### 4. Her own activities
- **Entry points**: "+ אימון חופשי" → new option **"פעילות קבועה / חיצונית"**; "+ פעילות" on her week (section "הפעילויות שלי" on Workouts, plus a "+" tile at the end of the row). Both work with or without a coach plan.
- **Add sheet**: icon chips. Her questionnaire's activities come first under "מהשאלון שלך", then פילאטיס, יוגה, שחייה, ריצה, הליכה, ספינינג, אופניים, ריקוד, קרוספיט, טניס/פאדל, סטודיו, then "אחר" + text. Then optional name, place / studio, time, duration and note. Frequency is a segmented "חד-פעמי" (date, default today) / "קבוע" (day chips א׳–ש׳ + an optional end date).
- **Details** (tap a tile): "סימון כבוצע" (disabled on a later day), "עריכה" (a series asks "רק הפעם" / "מעכשיו והלאה" on save), "מחיקה" (a series asks "רק הפעם" / "את כל הסדרה", which is confirmed again; a one-off is confirmed once), "הפסקת הסדרה" (confirm; the past is kept).
- **"הפעילויות הקבועות שלי"**: Settings → section "אימון" → its own page. Every series with its days, end, time and status (פעילה / מושהית / הסתיימה), plus עריכה / השהיה–חידוש / הפסקת הסדרה.
- **Tile**: the workout ticket's size, soft purple tint, dashed border, the activity icon, a "חיצוני" chip (+ a repeat icon when recurring), the name in Karantina, day · time · duration. Done = a Cherry Rose "בוצע ✓".
- **Counting (exactly)**:
  1. **Active days**: a day counts when she finished a workout that day (plan, free or cardio) or marked an activity done for it, each day once. It shows as "יום פעיל אחד / N ימים פעילים" on her week header.
  2. **Streak**: a week **without** a coach plan (neutral until now) counts when she marked ≥ 1 activity done that week. A week **with** a plan is completed only by the coach's workouts; activities never fill it in.
  3. They never touch plan completion, "perfect week" or the coach's stats; the coach sees them separately as "פעילויות נוספות".
- **Coach view** (read-only, labelled "נוסף ע״י המתאמנת"): on the dashboard week calendar on their days, and in coach mode as a section "פעילויות נוספות" on the trainee's Workouts tab. The coach-added external workout is unchanged.
- **Server**: `features/activities` (Activity: type / customType / title / place / time / durationMin / note; `schedule` once { date } or weekly { weekdays, startDate, endDate }; `pauses[]`; `exceptions[]` edit | skip per date; `done[]` per date). The pure rules are in `activitySchedule.ts`.
  - "רק הפעם" edit = a day exception. "מעכשיו והלאה" = the old series ends the day before and a new one starts (its later done marks and skips move with it).
  - Stop = end date yesterday, or today if today is already done. Done marks: today and up to 14 days back.
  - Only she writes (every query is scoped to the caller). A coach with a live coaching reads `GET /api/coach/trainees/:id/activities`.
  - 18 tests: weekly expansion per week, this-time vs from-now-on, delete one, stop, pause / resume, done + active days, streak, permissions.

## 1 — likely causes of a 400 on prod but not on dev, and what to look for in Render logs
Ranked by how likely they are, from the code:
1. **The key**: Google answers a wrong / revoked / badly pasted key with **400 INVALID_ARGUMENT** + `API_KEY_INVALID`, not 401. Until now that showed as `bad_request`. Fixed: it is now `auth`, and the log line says so.
2. **Location**: "User location is not supported for the API use" is a **400 FAILED_PRECONDITION**. The Render service runs in **Frankfurt** (`render.yaml`). If Google refuses the free tier there, it will say so now.
3. **`AI_MODEL` set on Render to a 2.x model**: we sent `thinkingLevel`, which only Gemini 3+ accepts → 400. Fixed (sent only to 3+). A `models/` prefix is also accepted now.
4. A model that was retired or mistyped answers **404**, which also showed as `bad_request`. The log now shows "404 NOT_FOUND: …".
5. Schema / prompt size are the same on dev and prod (fixed alias enums), so they are unlikely.

**After the deploy**, Render → `sistem-api` → Logs, search **`[ai]`** and **`[aiRecommendations]`**:
- `failed (auth): 400 INVALID_ARGUMENT: API key not valid…` → replace `GEMINI_API_KEY` in Render → Environment (names only, never paste values anywhere).
- `failed (bad_request): 400 FAILED_PRECONDITION: User location is not supported…` → region problem: a paid key, or move the service region.
- `failed (bad_request): 400 INVALID_ARGUMENT: …thinking…` / `404 NOT_FOUND` → check or unset `AI_MODEL` / `AI_FALLBACK_MODEL`.
- `[ai] refused: mode_off / missing_key` → `AI_MODE` / key not set.

You (admin) also see the same text on the failed draft under "פרטים טכניים".

## RTL fixes (item 5 audit)
| Where | Was | Now |
|---|---|---|
| Mobile slide-to-start knob | play triangle | direction arrow, flips (← in Hebrew) |
| Mobile Settings rows (my coach, phone, + the new row) | `ChevronLeft` + flip → pointed right ("back") in Hebrew | `ChevronRight` + flip → forward |
| Coach mode → Profile → payments row "עריכה" | same bug | fixed |
| Coach mode → publish confirm (send icon) | not mirrored (the message composer's is) | flips |
| Dashboard publish modal (send ×2) | not mirrored (the invite link row's is) | flips |
| Dashboard logout dialog icon | not mirrored (the sidebar's is) | `ConfirmDialog iconFlip`, flips |
| Dashboard nutrition builder back button | pointed forward in Hebrew | points right in Hebrew, mirrored in English |
| Dashboard "open" arrows (overview: week board, ending plans, pump card) | drawn ↖ and flipped only in Hebrew → English showed ↖ | drawn ↗, never flips (Hebrew looks the same) |

All the other chevrons / arrows were checked and are correct: back buttons, week / month / day navigators, gallery, row chevrons, accordion chevrons (down), the free-workout entry, auth arrows, the sidebar collapse chevron, the new-plan back buttons. CLAUDE.md note updated.

## Decisions / deviations (please confirm)
- **"לשמור לתרגיל הזה"** is kept on the phone with the session (like the rest timer itself), for this workout only. **"Saved per trainee on the server"** is the Settings default (`preferences.restDefaultSec`). Say if you want the per-exercise choice on the server too.
- **Priority** of rest lengths: her "this exercise" choice → the coach's rest → her default → 45″. So her saved choice wins over the coach's for the rest of that workout.
- **Streak with activities**: only weeks without a plan (see above). Self-guided trainees now get a streak from their activities.
- **Coach view in the dashboard**: activities show on the calendar of a week **that has a plan**. A week without a plan has no calendar there yet. Coach mode always shows this week's.
- The general list maps "אופניים" to the existing "רכיבה על אופניים" label and "יוגה / פילאטיס / ריקוד / קרוספיט / שחייה / ריצה" to the questionnaire's words. New: הליכה, ספינינג, טניס / פאדל, סטודיו, אחר.
- `/api/activities` reuses the name of the ATLAS logger removed in Phase 1. It is a new feature.

## Copy (DRAFT unless marked owner)
| Where | he | en |
|---|---|---|
| Admin AI box | פרטים טכניים | Technical details |
| Nutrition toggle (owner) / hint | להציג למתאמנת קלוריות למנה / היא תראה "עד X קלוריות למנה" מעל המנות שלה. כבוי — בלי מספרי קלוריות. | Show the trainee calories per portion / She sees "Up to X kcal per portion" above her portions. Off = no calorie numbers. |
| Trainee caption (owner) | עד {kcal} קלוריות למנה | Up to {kcal} kcal per portion |
| Rest sheet (owner) / saved | לשמור לתרגיל הזה / נשמר לתרגיל הזה | Save for this exercise / Saved for this exercise |
| Settings (row owner) | אימון · זמן מנוחה ברירת מחדל · כשהמאמנת לא קבעה זמן מנוחה לתרגיל. | Training · Default rest time · When your coach didn't set a rest time for an exercise. |
| Rest default error | לא הצלחנו לשמור את זמן המנוחה. נסי שוב. | Couldn't save your rest time. Try again. |
| Free menu (owner) / week button (owner) | פעילות קבועה / חיצונית · + פעילות | Regular / outside activity · + Activity |
| Section / empty | הפעילויות שלי · פילאטיס, יוגה, שחייה… הוסיפי את מה שאת עושה מחוץ לתוכנית, והוא יופיע כאן כל שבוע. | My activities · Pilates, yoga, swimming… add what you do outside the plan and it shows here every week. |
| Sheet | פעילות חדשה · עריכת פעילות · סוג פעילות · מהשאלון שלך (owner) · איזו פעילות? · שם (לא חובה) · מקום / סטודיו · שעה · משך (דקות) · הערה · תדירות · חד-פעמי / קבוע (owner) · תאריך · ימים בשבוע · עד תאריך (לא חובה) · שמירה | New activity · Edit activity · … |
| Sheet checks | בחרי סוג פעילות · בחרי לפחות יום אחד | Choose an activity type · Choose at least one day |
| Details (owner) | סימון כבוצע · עריכה · מחיקה · הפסקת הסדרה · רק הפעם · מעכשיו והלאה · את כל הסדרה | Mark as done · Edit · Delete · Stop the series · Only this time · From now on · The whole series |
| Details (draft) | ביטול הסימון · אפשר לסמן כבוצע ביום הפעילות. · עריכת הפעילות הקבועה · למחוק את הפעילות? · היא תיעלם מהשבוע שלך. · למחוק את כל הסדרה? · כל הימים שלה יימחקו, גם מהעבר. · להפסיק את הסדרה? · מה שכבר עשית נשאר. מהיום היא לא תופיע יותר. · הפסקה | … |
| List (title owner) | הפעילויות הקבועות שלי · אין לך עדיין פעילויות קבועות. · פעילה / מושהית / הסתיימה · השהיה / חידוש · כל {days} · עד {date} | My regular activities · … |
| Tile / coach (owner) | חיצוני · נוסף ע״י המתאמנת · פעילויות נוספות · בוצע | External · Added by the trainee · Extra activities · Done |
| Week header | יום פעיל אחד / יומיים פעילים / {count} ימים פעילים | 1 active day / {count} active days |
| New types | הליכה · ספינינג · טניס / פאדל · סטודיו · אחר | Walking · Spinning · Tennis / padel · Studio · Other |
| Server errors | 19 `activity_*` messages + `rest_default_invalid` (server locales) | |

## Files changed
- **Added**:
  - Server: `apps/server/src/features/activities/*` (model, types, constants, schedule rules, validation, service, controller, routes, done-days, 2 tests), `features/ai/providerErrorText.ts` + test, `features/users/__tests__/restDefault.test.ts`.
  - Packages: `packages/types/src/activities.ts`, `packages/api-client/src/{wakeRetry,sessionRestore,activitiesApi}.ts`, `packages/shared/src/activityDisplay.ts`.
  - Mobile: `apps/mobile/src/features/activities/*`, `services/activities`, profile `RestDefaultStepper` + `useRestDefault`, `TraineeWorkouts.css`.
  - Dashboard: `apps/dashboard/src/features/aiDraft/components/AiTechnicalDetails`, nutrition `PortionKcalToggle`, trainees `CalendarActivity` + `useTraineeActivityWeek`, `services/activities`.
  - Tests and shots: `scripts/{session-wake,workout-player}.test.ts`, `docs/phase-reports/screens-dec22/`.
- **Modified**: see `git status`.
  - Server: AI provider / runner / controller, achievements streak, nutrition plan + preferences, onboarding, users prefs, auth, coach routes, app, locales.
  - Packages: types, api-client, shared copy / splash hook / index, tokens `domains/workouts.css` (activity tile tokens).
  - Mobile: auth / splash, workouts player + rest + Workouts screen, nutrition rows, Settings, coach mode, slide-to-start, routes.
  - Dashboard: auth / splash, AI cards, nutrition builder, week calendar, RTL icon fixes.
  - Docs and config: `docs/PRD.md`, `vitest.i18n.config.mts`.
- **Deleted**: none.

## Dependencies
None added or removed. (The screenshots used Playwright installed only in the session's scratch folder, not in the repo.)

## How to test
- `npm run lint`, `npm test`, `npm run build` — all pass.
- Manual:
  1. **Waking**: stop the local server, open the app (signed in) → splash "מעירים את השרת…" (not the login). Start the server within 60 s → it goes on. Leave it off → after ~60 s "רענון". Same in the dashboard.
  2. **Halal**: the questionnaire's nutrition step has no "חלאל".
  3. **Activities**: Workouts → "+ פעילות" → קבוע, א׳+ג׳ → it shows on those days this week and next. Tap → סימון כבוצע (the week header counts the day) → עריכה → מעכשיו והלאה. Settings → אימון → הפעילויות הקבועות שלי → השהיה / הפסקת הסדרה. As the coach: dashboard trainee → תוכניות (calendar) and coach mode → אימונים.
  4. **Slide arrow**: Home → the knob shows ← in Hebrew, → in English.
  5. **Calories**: dashboard nutrition builder → the toggle → publish → the trainee's Nutrition tab shows "עד 150 קלוריות למנה" etc.
  6. **Player**: start a workout → one bar per exercise, "תרגיל 1 מתוך N", "סיום אימון". Tick a set on an exercise with no rest → 0:45 (or your Settings value). ±15″, "לשמור לתרגיל הזה" → the next set of that exercise rests that long.
  7. **AI**: as the admin, a failed draft shows "פרטים טכניים". As another coach, it does not.

## Known issues / TODOs
- Confirm the decisions above (where "this exercise" rest is stored, the rest priority, the streak rule, the dashboard calendar only on plan weeks).
- The activity add sheet asks for the date / time with the phone's own pickers (`type="date"` / `type="time"`).
- Push / notifications for activities: none (not asked).

## Suggested commits
Every commit builds in this order: the server and the shared types / labels first, then the shared client logic, then
each app.

1. `feat(server): sanitized AI error logs + admin details, her own activities API, default rest, calories per portion, remove halal`
2. `feat(auth): keep the session while the server wakes up (retry with backoff, sign out only on 401)`
3. `feat(dashboard): AI technical details for admins, calories-per-portion toggle, trainee activities on the calendar, RTL icon fixes`
4. `feat(mobile): her own activities, workout player by exercise + rest controls, default rest setting, calories per portion, slide arrow, RTL fixes`
5. `docs: Dec 22 remaining fixes report and PRD notes` (the screenshots are optional: add `docs/phase-reports/screens-dec22` to the last command if you want them in the repo, 6.7 MB)

```
git add -A -- apps/server packages/types packages/shared/src/copy apps/mobile/src/features/onboarding/data/options.ts && git commit -m "feat(server): sanitized AI error logs + admin details, her own activities API, default rest, calories per portion, remove halal"
git add -A -- packages/api-client packages/shared/src/hooks/useSplashStage.ts packages/shared/src/index.ts packages/shared/src/activityDisplay.ts apps/mobile/src/services/auth apps/mobile/src/components/common/SplashScreen apps/mobile/src/features/auth apps/dashboard/src/services/auth apps/dashboard/src/components/common/SplashScreen apps/dashboard/src/features/auth scripts/session-wake.test.ts vitest.i18n.config.mts && git commit -m "feat(auth): keep the session while the server wakes up (retry with backoff, sign out only on 401)"
git add -A -- apps/dashboard && git commit -m "feat(dashboard): AI technical details for admins, calories-per-portion toggle, trainee activities on the calendar, RTL icon fixes"
git add -A -- apps/mobile packages/tokens scripts/workout-player.test.ts && git commit -m "feat(mobile): her own activities, workout player by exercise + rest controls, default rest setting, calories per portion, slide arrow, RTL fixes"
git add -A -- docs/PRD.md docs/phase-reports/dec22-remaining-fixes.md && git commit -m "docs: Dec 22 remaining fixes report and PRD notes"
```
