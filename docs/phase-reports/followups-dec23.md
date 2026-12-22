# Follow-ups (Dec 23): next week line, empty plan, a richer History tab

## Summary
1. **Next week**: not published → "המאמנת שלך מכינה אותו. הוא ייפתח כשתפרסם" (one calm line); published → "נפתח ביום א׳"
   above its first workout.
2. **A plan without workouts** gets the designed empty week (hero, her own workouts, action cards); no "free workout"
   extra card under it.
3. **Dashboard week calendar**: already done and committed (`d0cd5a9`). Days are ≥ 152px (140px left the tiles 124px
   wide and names cut to "Swi…"), 12px gaps, sideways scroll that snaps to today, one-line names with tooltips, a
   person badge, 24px from the ring.
4. **History tab** (on the soft surface):
   - three white stat cards (pink dumbbell / purple calendar / orange trophy on its tint in #c75a00 = `--ink-orange`),
     numbers in Barlow Condensed 36px;
   - the month card: title + streak chip ("רצף של שבוע", from `/api/achievements` streak), "11 אימונים · 10 ימים
     פעילים · 475 דק׳" (numbers in `<bdi dir="ltr">`), no Latin eyebrows;
   - calendar: plan workout = filled solid-pink circle, free workout = ink dot, her own done workouts = dots in their
     type color (max 3), record = small star badge, today ringed, empty days lighter; every day up to today is
     tappable → "יום ג׳, 22 בדצמ׳" + that day's cards under the calendar, or "יום מנוחה";
   - list: white cards 12px apart with a 40px start tile (plan letter in its color / dumbbell for free / the type icon
     for her own workouts), "חלקי" / "חופשי" / "שיא אישי" / "חיצוני" chips, week headers with a thin minutes bar vs the
     week before; filters unchanged (her own workouts show under "הכול" only).
   - **Server**: `GET /api/activities/done` (trainee only, her own): every day she marked one of her own workouts done.

## Screenshots — `docs/phase-reports/screens-followups-dec23/` (local only, HE, 390px)
`after-he-history.png` (whole tab), `after-he-calendar.png`, `after-he-tapped-day.png`, `after-he-rest-day.png`.
There are no "before" shots this round.

## Copy (DRAFT)
| he | en |
|---|---|
| {count} · {days} · {minutes} · יום פעיל אחד / 2 ימים פעילים / {count} ימים פעילים · {count} דק׳ | same shape · 1 active day / {count} active days · {count} min |
| רצף של שבוע / רצף של שבועיים / רצף {count} שבועות | 1-week streak / {count}-week streak |
| יום מנוחה · זמן האימונים מול השבוע הקודם (the bar's label) | Rest day · Workout time vs the week before |

Removed keys: `history.clearDay`, `history.emptyDay` (a tapped day no longer filters the list).

## Decisions / known issues
- A tapped day opens its own section under the calendar; the list below stays the whole month (it used to filter).
- "Total workouts" and "this month" now count her own done workouts too; records count logs only.
- The "LOG" eyebrow was removed along with "MONTH" (no Latin eyebrows on the tab).
- Week bar: full when the week matched or beat the week before (or the week before had none).
- Test suite: `coachArchive.test.ts` failed once under full load and passes alone (8/8) — the known flake.

## Files changed
- **Added**: mobile `workouts/components/{ActivityLogRow,HistoryDay}/`, this report.
- **Modified**: server activities (service, controller, routes, API test); `packages/types` activities
  (`ActivityDoneResponse`); `packages/api-client` (`listDoneActivities`); mobile activities service; workouts
  `HistorySummary`, `MonthCalendar`, `WorkoutLogGroup`, `WorkoutLogRow`, `NextWeekLock`, `WorkoutsScreen`,
  `WorkoutsPage`, `data/historyDisplay.ts`, `hooks/useWorkoutHistory.ts`, copy; `packages/tokens/domains/workouts.css`
  (`--size-log-tile` replaces the side-bar tokens; stat / dot / badge / bar sizes).

## Dependencies
None.

## Checks
`npm run lint` (old warnings only; i18n audit clean; contrast audit no findings) · type checks mobile / dashboard /
server · `npm test` 831/832 + the flake passing alone · copy parity 79/79.

## Suggested commits
```
git add -A -- packages/types/src/activities.ts packages/api-client/src/activitiesApi.ts apps/server/src/features/activities
git commit -m "feat(server): list her done activity days for the History tab"
git add -A -- apps/mobile/src/features/workouts apps/mobile/src/services/activities/activitiesService.ts packages/tokens/domains/workouts.css
git commit -m "feat(mobile): richer History tab, empty plan uses the empty week, next week line by publish state"
git add -A -- docs/phase-reports/followups-dec23.md
git commit -m "docs: Dec 23 follow-ups report"
```
