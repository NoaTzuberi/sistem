# Workouts tab — a designed empty week (Dec 23)

## Summary
With no plan this week the plan tab sits on the soft surface (#F6F4F7) with white cards:
- **Hero**: a 56px pink-tint icon tile (calendar + sparkle), "השבוע עוד לא נבנה" (Karantina 34px), one line for her
  state (coach → "<first name> בונה לך תוכנית. בינתיים אפשר:", waiting → "התוכנית הראשונה שלך בדרך…", self-guided →
  "בואי נתכנן את השבוע:"), and a 7-day dot strip (today ringed; a day with a finished workout = pink, a done workout
  of her own = its type color).
- **Her own workouts this week** (if any) in the week row, then **three action cards** in the free-workout sheet's
  style: free strength (pink, full width) → the free workout; add a recurring workout (blue) → the add flow; free run
  (orange) → the run builder. A 3-row stack when the row is under 330px (e.g. 360px screens).
- **Removed**: the duplicate "+ אימון" pill (everywhere: the week row's last tile is the one entry), the big dashed box
  on an empty week, the Latin eyebrows on the plan tab (THIS WEEK / CARDIO / NEXT WEEK / EXTRA), the grey "no plan" line.
- **"שבוע הבא"** not published yet → one calm line: 🔒 range · "נפתח ביום א׳" (no box).
- **Server**: the week response has `workoutDays` (the days she finished a workout — plan, free or cardio) for the strip.

## Screenshots — `docs/phase-reports/screens-empty-week/` (local only)
`before-he-*` and `after-{he,en}-*`: 1 coach · 2 waiting · 3 self-guided · 4 with her own workouts;
`after-he-3-self-guided-360.png` (the stacked cards). There are no English "before" shots: a run labelled "before" used
the new code by mistake, so I deleted it.

## Copy (DRAFT unless from the request)
| he | en |
|---|---|
| השבוע עוד לא נבנה · {name} בונה לך תוכנית. בינתיים אפשר: · התוכנית הראשונה שלך בדרך. בינתיים אפשר: · בואי נתכנן את השבוע: (owner) | This week isn't built yet · {name} is building your plan. Meanwhile you can: · Your first plan is on its way. Meanwhile you can: · Let's plan your week: |
| אימון כוח חופשי · הוספת אימון קבוע · ריצה חופשית · נפתח ביום א׳ (owner) | Free strength workout · Add a recurring workout · Free run · Opens on Sunday |
| DRAFT: המאמנת שלך בונה לך תוכנית. בינתיים אפשר: (no coach name) · בוני אימון משלך · פילאטיס, יוגה, שחייה… · יוצאות לרוץ · עוד אין ימים פעילים השבוע · מה אפשר לעשות | Your coach is building your plan. Meanwhile you can: · Build your own workout · Pilates, yoga, swimming… · Head out for a run · No active days yet this week · What you can do |

Removed keys: workouts `plan.nextWeekLocked`, `selfGuided.{title,text,action}`; activities `sectionEmpty`.

## Decisions / known issues
- "נפתח ביום א׳" now replaces "המאמנת שלך מכינה אותו…" for every locked next week (as asked), even though it really
  opens when the coach publishes.
- A plan that exists but has no workouts keeps its old "no workouts in this plan" line (only "no plan" got the new state).
- Strip color: a finished workout wins over her own workout on the same day (pink).

## Files changed
- **Added**: mobile `workouts/components/{EmptyWeekHero,WeekDotStrip,QuickStartCards}/`, `workouts/data/emptyWeek.ts`,
  `workouts/hooks/useEmptyWeek.ts`, this report.
- **Modified**: mobile `WorkoutsScreen` (+ css), `WorkoutsPage` (soft surface via AppShell), `NextWeekLock` (+ css),
  workouts + activities copy, `activities/data/activityIcons.tsx` (calendarSparkle); `packages/types` activities
  (`workoutDays`); server `activity.service.ts` + API test; `packages/tokens/domains/workouts.css`; `docs/PRD.md` §5.4b.

## Dependencies
None.

## Checks
`npm run lint` (old warnings only; i18n audit clean; contrast audit no findings) · type checks mobile / dashboard /
server · `npm test` 831/831 + 79/79.

## How to test
`npm run dev` → a trainee without a plan this week (with a coach / waiting / self-guided) → Workouts: the hero line
matches her state; finish a free workout or mark one of her workouts done → its dot fills; the three cards open free
strength / the add sheet / the run builder; add a workout of her own → its tile row appears above the cards. Check
360 / 375 / 430px and English.

## Suggested commits
```
git add -A -- packages/types/src/activities.ts apps/server/src/features/activities/activity.service.ts apps/server/src/features/activities/__tests__/activitiesApi.test.ts
git commit -m "feat(server): the activity week lists the days she finished a workout"
git add -A -- apps/mobile/src/features/workouts apps/mobile/src/features/activities/copy apps/mobile/src/features/activities/data/activityIcons.tsx packages/tokens/domains/workouts.css
git commit -m "feat(mobile): designed empty week on Workouts - hero with week dots, three action cards, calm next-week line, no duplicate add or Latin eyebrows"
git add -A -- docs/PRD.md docs/phase-reports/empty-week.md
git commit -m "docs: empty week report and PRD note"
```
