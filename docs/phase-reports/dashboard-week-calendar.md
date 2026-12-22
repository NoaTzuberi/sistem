# Dashboard week calendar — roomier tiles, no overflow (Dec 23)

## Summary
- **Columns**: each day ≥ 152px (`--width-pw-day-min`), 12px gaps; when the week doesn't fit the row scrolls sideways
  inside the card (scroll-snap), never squeezes. On load it brings today's column into view (`useScrollToToday`).
  Today keeps its pink column with 8px inner padding.
- **Tiles** (plan workouts + her own): 12px padding, 8px between tiles, radius 16. Row 1 = name on one line with an
  ellipsis (full name in the tooltip; her workouts: the 28px type square first), row 2 = count / time in muted 13px,
  row 3 = the status chip. Everything is `min-width: 0` + ellipsis, so nothing overflows the tile.
- **"Added by the trainee"**: a small person badge in the tile's tone at the top end corner (tooltip + aria-label)
  instead of the 2-line text; the dashed border still marks it as hers.
- **Summary block**: unchanged; 24px between the ring and the columns (measured at 1280 / 1440, HE + EN).

## Screenshots — `docs/phase-reports/screens-dashboard-calendar/` (local only)
`before-{he,en}-{1280,1440}.png` / `after-{he,en}-{1280,1440}.png` (the week card only).

## Decisions / known issues
- At 1280px about 3–4 days are visible beside the summary block, the rest scroll (the summary keeps its place).
  ~140px columns left the tiles only 124px wide, so the minimum is 152px. If you want all seven days visible at once,
  the summary could move above the calendar below ~1600px. Your call.
- Plan workouts have no icon (they keep their color strip + name), as before.

## Files changed
- **Added**: `apps/dashboard/src/features/trainees/hooks/useScrollToToday.ts`, this report.
- **Modified**: dashboard `trainees/components/{WeekCalendar,CalendarDay,CalendarWorkout,CalendarActivity}`;
  `packages/tokens/domains/dashboard.css` (calendar sizes).

## Dependencies
None.

## Checks
Dashboard type check passes · `npm run lint` (oxlint: old warnings only; i18n audit clean; contrast audit no findings) ·
copy parity 79/79.

## How to test
`npm run dev:all` → dashboard → a trainee → תוכניות: check at 1280 and 1440, Hebrew and English. Hover a cut name
(full name), hover the person badge ("נוסף ע״י המתאמנת"), scroll the days sideways.

## Suggested commits
```
git add -A -- apps/server/src/i18n/locales/he.ts apps/server/src/i18n/locales/en.ts docs/phase-reports/activities-followups.md
git commit -m "fix(server): owner wording for the new-run refusal message"
git add -A -- apps/dashboard/src/features/trainees/components/WeekCalendar apps/dashboard/src/features/trainees/components/CalendarDay apps/dashboard/src/features/trainees/components/CalendarWorkout apps/dashboard/src/features/trainees/components/CalendarActivity apps/dashboard/src/features/trainees/hooks/useScrollToToday.ts packages/tokens/domains/dashboard.css
git commit -m "fix(dashboard): roomier week calendar - min day width with sideways scroll, one-line tile names, person badge for her workouts"
git add -A -- docs/phase-reports/dashboard-week-calendar.md
git commit -m "docs: dashboard week calendar report"
```
