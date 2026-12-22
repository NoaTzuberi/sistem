# Workout log page — pink stage (Dec 23)

## Summary
The trainee's workout log page (`/workouts/logs/:logId`, from History / Home / Workouts) now opens on the player's pink
stage:
- **Stage** (`LogStage`): gradient + grain, full bleed under the safe areas, theme-color = the stage top
  (`AppShell top="stage"`); a white-20% back button; the date in white 80%; the name in Karantina 48px; chips
  ("חופשי" and/or "חלקי" / "הושלם") in white 20%; a sets ring (done / planned, e.g. 55% · 6/11) white on white 25%
  that draws in over 400 ms (static under reduced motion).
- **Stat cards** (`LogStatCards`) ride up over the stage edge: duration (pink), total volume (purple), sets done
  (orange) — plus "שיאים" (trophy, orange) only when the workout set a record (then 2 × 2). Numbers Barlow 32px.
- **Daily Pump** (`PumpPhotoCard`): no photo → a pink-tint card with a camera tile and a solid-pink "הוספת תמונה" pill
  (the phone's camera / gallery picker; same compress + private upload as the summary, `usePumpPhotoUpload`); with a
  photo → the photo (radius 16) and its date.
- **Summary** (`LogSummaryCard`): a card with a pen tile + "איך היה האימון?" (or her rating / notes) → the summary screen.
- **Exercises** (`WorkoutLogSets`): done sets with the number circle, "12 × 10.5 ק״ג" (numbers in `<bdi dir="ltr">`) and
  a cherry check; a record set gets an orange "שיא"; partial → missed sets muted with "דילגת" and "2 מתוך 3 סטים" in the
  header; nothing done → one compact row with a grey "לא בוצע" chip that expands to the planned sets.
- Content clears the dock + safe area.

## Who uses these components
Only the trainee's log page. The coach's views have their own components and were not changed:
dashboard `trainees/components/WorkoutLogDetails` (+ `WorkoutLogCard`) and mobile coach mode
`coach/components/WorkoutLogList`. Say if they should get the same look.

## Screenshots — `docs/phase-reports/screens-log-summary/` (local only, 390px)
`before-he-{partial-pr,free}` · `after-{he,en}-{partial-pr,partial-pr-expanded,free}`.

## Copy (DRAFT)
| he | en |
|---|---|
| הושלם · {done} מתוך {total} סטים בוצעו (the ring's label) · {done} מתוך {total} סטים · לא בוצע · דילגת · שיא · שיאים | Completed · {done} of {total} sets done · {done} of {total} sets · Not done · Skipped · PR · Records |
| הוספת תמונה · תמונה אחת מהיום — רק את והמאמנת שלך רואות אותה · איך היה האימון? | Add a photo · One photo from today — only you and your coach can see it · How was the workout? |

## Files changed
- **Added**: mobile `workouts/components/{LogStage,LogStatCards,PumpPhotoCard,LogSummaryCard}/`, `data/logPage.ts`,
  `data/pumpPhotoErrors.ts` (moved out of PumpPhotoField), `hooks/usePumpPhotoUpload.ts`, this report.
- **Deleted**: `workouts/components/SummaryStats/` (only this page used it).
- **Modified**: `WorkoutLogPage` (+ css), `WorkoutLogSets` (+ css), `BackButton` (variant `stage`), `PumpPhotoField`,
  workouts copy; tokens `semantic/surfaces.css` (white 20 / 25 / 80% on the stage), `domains/workouts.css` (log sizes).

## Dependencies
None.

## Checks
`npm run lint` (old warnings only; i18n audit clean; contrast audit no findings) · type checks mobile / dashboard ·
copy parity 79/79. No server change.

## Suggested commits
```
git add -A -- apps/mobile/src/features/workouts packages/tokens/semantic/surfaces.css packages/tokens/domains/workouts.css
git commit -m "feat(mobile): workout log page on the pink stage - sets ring, stat cards, Daily Pump and summary cards, compact skipped exercises"
git add -A -- docs/phase-reports/log-summary.md
git commit -m "docs: workout log page report"
```
