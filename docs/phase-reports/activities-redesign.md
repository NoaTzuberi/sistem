# Her own workouts — redesign from the prototype (Dec 22)

## Summary
All 5 screens of `docs/design/trainee-activities.html` are built in the mobile app: the 2×2 free-workout sheet, the
two-step add flow ("איזה אימון?" → details), colored week tiles + detail sheet, and "האימונים הקבועים שלי".
Every type has one color (the prototype's 7-color palette) and one line icon (24px grid, 2px stroke, round caps),
kept in ONE map. Called "אימון" everywhere (app, shared labels, server messages). Running is not offered.
Lint (oxlint + i18n + contrast), all type checks and 828/829 server tests pass — the one failure
(`coachArchive.test.ts`, untouched code) passes 8/8 when run alone: a timing flake under load.

## Screenshots — `docs/phase-reports/screens-activities/`
`before-*` (old code) and `after-*` (Hebrew, 375px), `after-en-*` (English). Numbers follow the prototype:
1 free menu · 2 picker · 3 details (3b "אחר", 3c an orange type scrolled) · 4 week tiles · 4b detail sheet ·
5 my recurring · 6 coach mode (read-only). Checked at 360px too.

## Type list (picker order)
- **★ מהשאלון שלך**: her questionnaire picks (running left out; "טניס" shown as "טניס / פאדל" — no duplicate).
- **עוד אימונים**: the prototype's list — פילאטיס, יוגה, שחייה, ספינינג, פונקציונלי, ריקוד, טניס / פאדל, הליכה,
  אופניים, סטודיו — then every other onboarding activity (חדר כושר / אימוני כוח, קליסטניקס, קרוספיט, חתירה, הליכת
  שטח, קפיצה בחבל, מוביליטי, אגרוף, אומנויות לחימה, ג'יו־ג'יטסו ברזילאי, מואי תאי, גלישה, סקייטבורד, טיפוס, סקי,
  סנובורד, כדורגל, כדורסל, כדורעף, טניס שולחן, בדמינטון, רוגבי), then "אחר".
- Colors: `apps/mobile/src/features/activities/data/activityTypes.ts` (`ACTIVITY_COLORS`). Prototype choices kept;
  the rest spread over the same palette. Palette tokens: `packages/tokens/domains/workouts.css` (`--activity-<color>`).
- Icons: `apps/mobile/src/features/activities/data/activityIcons.tsx` (`ACTIVITY_ICONS`) — replace an entry to swap.

### Icons that are stand-ins (custom icons welcome)
| Type | Stand-in |
|---|---|
| מוביליטי | arrows around a joint |
| אומנויות לחימה | a tied belt |
| ג'יו־ג'יטסו ברזילאי | a gi (kimono) |
| מואי תאי | a kicking figure |
| גלישה | a wave |
| סקי | a skier |
| סנובורד | a snowflake |

The rest are drawn to match (kettlebell, barbell, jump rope, stationary bike for ספינינג, balls, shuttlecock, climbing wall…).

## Rules kept
- Tokens only (new palette + sizes in `domains/workouts.css`); each component its own `.tsx` + `.css`; logic in
  hooks (`useActivityEditor` now owns the two steps + the end-date toggle).
- No white text on a light fill: chosen day / duration chips use a darker "chip" fill per color; **orange** chips
  are tint + orange ink with a ring (owner: no fill for white text on orange). The only white-on-orange is the
  decorative icon square (marked `contrast-ignore` with the reason).
- No green: done = Cherry Rose check. RTL: logical CSS, the free-sheet arrow flips, icons never do. Motion: press
  scale, hover only under a fine pointer, staggered card pop-in, step rise-in, all off under reduced motion.

## Decisions / known issues
- **Running**: not offered any more. The server still accepts `running` so older saved ones keep working and show
  with the run icon. Say if the server should refuse new ones.
- The week keeps its ticket row ("אימונים נוספים" section), restyled as the prototype's tiles — not regrouped by day.
- The add sheet now opens on "אימון קבוע" with today's day on (the prototype's default).
- Duration = chips 30′/45′/60′/90′ (tap again to clear); an older other length shows as an extra chip. Minutes now
  read "50′" in both apps.
- Kept beyond the prototype: the note field, and a date field for "חד-פעמי".
- The **dashboard** calendar still shows these in the old purple (not part of this request).
- DRAFT wording (owner to confirm) in the table below.

## Copy (DRAFT unless from the prototype / owner)
| he | en |
|---|---|
| אימון קבוע / חד-פעמי · איזה אימון? · זמן האימון · אימון קבוע או חד-פעמי? · באילו ימים? · האימונים הקבועים שלי · אימון קבוע חדש (owner / prototype) | Recurring / one-time workout · Which workout? · Workout time · Recurring or one-time? · Which days? · My recurring workouts · New recurring workout |
| מה בא לך לעשות היום? · בוני אימון משלך · עבודה ומנוחה בלופ · יוצאות לרוץ · פילאטיס, יוגה, שחייה… (prototype) | What do you feel like doing today? · Build your own workout · Work and rest on a loop · Head out for a run · Pilates, yoga, swimming… |
| מהשאלון שלך · עוד אימונים · האימון · החלפה · שם (לא חובה) · מקום / סטודיו · חד-פעמי · עד תאריך (לא חובה) · שמירה (prototype) | From your questionnaire · More workouts · Workout · Change · Name (optional) · Place / studio · One-time · Until (optional) · Save |
| סימון כבוצע · בוצע · ביטול הסימון · חיצוני · כל שבוע · עריכה · מחיקה · הפסקת הסדרה · השהיה · חידוש (prototype) | Mark as done · Done · undo · External · Every week · Edit · Delete · Stop the series · Pause · Resume |
| מופיעים לבד בשבוע שלך, כל שבוע. · פעם אחת / פעמיים / {n} פעמים בשבוע · פעיל / מושהה / הסתיים (prototype, made masculine for "אימון") | They show up on your week by themselves, every week. · Once / Twice / {n} times a week · Active / Paused / Ended |
| DRAFT: + אימון · הוספת אימון · אימונים נוספים · עריכת אימון · הערה (לא חובה) · בחרי איזה אימון · אפשר לסמן כבוצע ביום האימון. · למחוק את האימון? · הוא ייעלם מהשבוע שלך. · לערוך את האימון הקבוע · אין לך עדיין אימונים קבועים. · לא הצלחנו לטעון את האימונים. | + Workout · Add a workout · Extra workouts · Edit workout · Note (optional) · Choose a workout · You can mark it done on the day. · Delete the workout? · It disappears from your week. · Edit the recurring workout · You don't have recurring workouts yet. · Couldn't load your workouts. |
| Short names: פונקציונלי · אופניים (prototype) | Functional · Cycling |
| Server: 9 `activity_*` messages now say אימון / workout | |

## Files changed
- **Added**: mobile `features/activities/components/{ActivityBadge,ActivityField,ActivityTypePicker,DurationChips}/`,
  `features/activities/data/activityIcons.tsx`, this report, `docs/phase-reports/screens-activities/`.
- **Deleted**: mobile `features/activities/components/ActivityTypeChips/`.
- **Modified**: mobile activities (sheet, detail sheet, tile, strip, section, icon, weekday chips, page, copy, form,
  types, editor hook), `features/workouts` FreeMenuSheet + copy; `packages/shared` activityDisplay + copy;
  `packages/tokens/domains/workouts.css`; server `i18n/locales/{he,en}.ts`; `docs/PRD.md` §5.4b.

## Dependencies
None added or removed (screenshots used the scratch-folder Playwright, not the repo).

## How to test
1. `npm run lint && npm test` · `npm run dev`, sign in as a trainee.
2. Workouts → "+ אימון חופשי" → 4 colored cards → "אימון קבוע / חד-פעמי" → tap a tile → details: "החלפה" goes back,
   pick days / duration → שמירה → the tile shows in its color on "אימונים נוספים".
3. Tap the tile → "סימון כבוצע" (tile fades + cherry check) → עריכה / מחיקה / הפסקת הסדרה.
4. Settings → "האימונים הקבועים שלי" → השהיה (card fades) / חידוש / "+ אימון קבוע חדש".
5. Switch to English (Settings) and repeat; check 360px and 430px widths. Coach mode → trainee → אימונים (read-only).

## Suggested commits
1. `feat(server): call her own activities "workout" in error messages`
2. `feat(shared): workout type short names, minutes as 50′, "אימונים נוספים"; activity palette tokens`
3. `feat(mobile): her own workouts redesign — 2×2 free-workout sheet, two-step add flow, a color + icon per type, tiles, detail sheet, recurring list`
4. `docs: activities redesign report, screenshots, PRD §5.4b and the prototype`

```
git add -A -- apps/server/src/i18n/locales/he.ts apps/server/src/i18n/locales/en.ts
git commit -m "feat(server): call her own activities \"workout\" in error messages"
git add -A -- packages/shared/src/activityDisplay.ts packages/shared/src/copy/he.ts packages/shared/src/copy/en.ts packages/tokens/domains/workouts.css
git commit -m "feat(shared): workout type short names, minutes as 50′, extra workouts label; activity palette tokens"
git add -A -- apps/mobile/src/features/activities apps/mobile/src/features/workouts/components/FreeMenuSheet apps/mobile/src/features/workouts/copy
git commit -m "feat(mobile): her own workouts redesign - 2x2 free-workout sheet, two-step add flow, a color and icon per type, tiles, detail sheet, recurring list"
git add -A -- docs/PRD.md docs/phase-reports/activities-redesign.md docs/phase-reports/screens-activities docs/design/trainee-activities.html
git commit -m "docs: activities redesign report, screenshots, PRD 5.4b and the prototype"
```
