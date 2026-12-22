# Her own workouts — follow-ups + a lighter add flow (Dec 22)

## Summary
- **Server**: NEW activities of type `running` are refused (`activity_type_retired`); a run saved before still edits,
  keeps its type and shows as before; nothing can be changed TO running.
- **Week**: her workouts sit on their day in the same row as the plan's workouts ("כל האימונים השבוע"): Sunday first,
  a day's plan workouts then hers, plan workouts without a day last, "+ הוספת אימון" at the end. The separate
  "אימונים נוספים" row is gone. Tiles unchanged.
- **One shared map**: color + icon per type moved to `@sistem/shared` `activityLook.ts` (icons as plain shapes, each app
  draws them); color scopes in `packages/tokens/domains/activity-colors.css`. Dashboard calendar and coach mode use
  it, each item says "נוסף ע״י המתאמנת". The old purple tokens are deleted.
- **Add flow, step 2**: the soft surface (#F6F4F7) with white cards ("פרטים", "זמן האימון", "אימון קבוע או
  חד-פעמי?", "הערה"), 56px rows with a divider, a 32px icon tile in the type's tint. RTL bug fixed: placeholder,
  value and the time sit next to the icon in HE and EN. "אחר" chosen chips/days are pink.
- `docs/phase-reports/screens-*/` is gitignored.

## Screenshots — `docs/phase-reports/screens-activities-followups/` (local only)
`before-he-*` / `after-he-*` / `before-en-*` / `after-en-*`: 1 details · 2 details "אחר" · 3 week · 4 coach mode ·
5 dashboard calendar.

## Decisions / known issues
- The week stays a swipe row of tickets (the tiles are ticket-sized); "on its day" = ordered by day in that row,
  not a vertical day-by-day list. Say if you want the prototype's vertical list instead.
- Coach mode keeps its own "אימונים נוספים" section (read-only tiles, now each labelled). Not merged into the plan
  cards there.
- Field alignment follows the app's direction (physical `text-align` per `dir`, marked); typed text still gets
  `dir="auto"` so Hebrew / English each read correctly. An empty field uses the app's direction.
- `docs/phase-reports/screens-activities/` was already committed: the `.gitignore` rule doesn't untrack it. The
  commands below include a `git rm -r --cached` for it (files stay on disk).
- New wording (owner's, from the request): "פרטים" / Details, "הערה" / Note. DRAFT: server `activity_type_retired`
  "ריצה נרשמת מ"ריצה חופשית" או מהריצות שלך." / "Log runs from "Free run" or your own runs."

## Files changed
- **Added**: `packages/shared/src/activityLook.ts`, `packages/tokens/domains/activity-colors.css`; mobile
  `activities/components/{ActivityGroup,ActivityAddTile,ActivitySheets}/`, `activities/hooks/useActivitySheets.ts`,
  `workouts/data/weekRow.ts`; dashboard `trainees/components/ActivityTypeIcon/`; this report.
- **Deleted**: mobile `activities/components/ActivitiesSection/`, `coach/components/TraineeWorkouts/TraineeWorkouts.css`.
- **Modified**: server activities (constants, validation, service, API test) + `i18n/locales/{he,en}.ts`; shared index;
  tokens (`tokens.css`, `domains/workouts.css`, README); mobile activities (field, sheet, tile, strip, chips, badge,
  icon, picker, detail sheet, page, icons/types data, copy), workouts (WorkoutsScreen, carousel, WeekHeader, FreeMenuSheet),
  coach `TraineeWorkouts`; dashboard `CalendarActivity`; `.gitignore`; `docs/PRD.md` §5.4b.

## Dependencies
None.

## Checks
`npm run lint` (oxlint: only the old warnings; i18n audit clean; contrast audit no findings) · type checks mobile /
dashboard / server pass · `npm test` 830/830 + 79/79.

## How to test
1. `npm run lint && npm test` · `npm run dev:all`, sign in as a trainee with a plan.
2. Workouts → "כל האימונים השבוע": her workouts between the plan's, by day; "+ אימון" / the last tile add one.
3. Add flow → pick a type → white cards on the soft surface; clear a field: the placeholder sits next to its icon;
   switch to English and repeat; pick "אחר": chosen duration / days are pink.
4. Try to POST a `running` activity → 400. Coach mode → trainee → אימונים: colored tiles "נוסף ע״י המתאמנת";
   dashboard → trainee → תוכניות: the calendar shows them in their color + icon.

## Suggested commits
```
git add -A -- apps/server/src/features/activities apps/server/src/i18n/locales/he.ts apps/server/src/i18n/locales/en.ts
git commit -m "feat(server): refuse new running activities, keep old ones working"
git add -A -- packages/shared/src/activityLook.ts packages/shared/src/index.ts packages/tokens/tokens.css packages/tokens/domains/activity-colors.css packages/tokens/domains/workouts.css packages/tokens/README.md
git commit -m "feat(shared): one shared color and icon map for her own workouts; activity color scopes in tokens"
git add -A -- apps/mobile/src/features/activities apps/mobile/src/features/workouts apps/mobile/src/features/coach/components/TraineeWorkouts
git commit -m "feat(mobile): her workouts on their day in the week row, grouped white cards in the add flow, RTL field fix, labelled coach tiles"
git add -A -- apps/dashboard/src/features/trainees/components/CalendarActivity apps/dashboard/src/features/trainees/components/ActivityTypeIcon
git commit -m "feat(dashboard): her workouts on the calendar in their type color and icon"
git rm -r --cached --quiet docs/phase-reports/screens-activities
git add -A -- .gitignore docs/PRD.md docs/phase-reports/activities-followups.md
git commit -m "docs: activities follow-ups report, PRD 5.4b; keep report screenshots local"
```
