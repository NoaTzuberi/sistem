# Workout bank — built, in the approved design (Dec 29)

## Summary
- **Real feature**, following docs/design/coach-workout-bank.html (desktop + phone):
  - the **bank page**: "הוספת אימון חדש", Sistem / שלי, 3 location tiles with counts (+ the home row), colored type chips, search + "רמה ומשך" sheet, airy cards in 1 / 2 / 3 columns by content width;
  - the **detail sheet**: side panel on desktop, full screen on a phone; tinted hero + 3 stats, the warm-up switch, soft exercise cards, a purple EMOM / AMRAP card, sticky "הוספה לאימון" + "שכפול ועריכה";
  - a **bank workout in the plan builder**: tab cards with letter tiles, the tinted header with the name field, "מבנק האימונים" and "שמירה לבנק שלי", the new rows, and a dashed "הוספת תרגיל".
- **Adding a bank workout:**
  - in the builder: "+ אימון → מהבנק" (also a start card in an empty week);
  - from the bank page: "הוספה לאימון" → pick the trainee → her new-plan flow → the builder adds the workout;
  - "הוספת אימון חדש", or editing a copy made with "שכפול ועריכה", opens the **bank editor** (same workout card as the builder).
- **Mobile dashboard header** (all pages under 860px): the logo, actions and menu on their own bar, and the page path below it with room to breathe.
- **Server:** the `Template` model now holds bank workouts (system / coach, draft / published). The bank API lives under /api/coach/workout-bank, plus the admin's publish switch. Plan exercises carry the bank fields.
- **Import:** `--apply` ran on **dev only**. All 35 workouts are **drafts** (only an admin sees them), 58 exercises were created with `needsReview`, and home tags were added.

## Fidelity to Yael's sheets (Dec 29)
Her content is imported **verbatim** from the displayed cell text: workout names, exercise names, sets, reps, rest and tips. Only these changes are made:
- "X / Y" becomes the main exercise + one-tap alternatives.
- The "(English)" part moves to the English line, which shows the matched library exercise.
- Units are parsed: "8-12" → "8–12", "90-120 שנ'" → "מנוחה 90–120″", "לכל רגל", "צעדים".

Rules added during this round, after checking real rows:
- Her Hebrew is paired with the English options only when she wrote full names: "X / Y", or "X או Y" where both start with the same word.
- A phrase like "לחיצת חזה בשכיבה עם משקולות יד או מוט" lists its options in a different order than the English. It stays **whole** on the main exercise, and the alternative shows its English library name. Before this rule, the dumbbell wording landed on the barbell exercise.
- Leftover cell text stays verbatim next to the target, brackets included: "(או 30 שניות)", "רצופות", "(20 שנ' לכל רגל)". It is never reinterpreted.
- Tips are exactly as written. The section and focus cells are the description, verbatim.

**Check table** (3 workouts, every row: sheet text → what the app shows): `docs/phase-reports/screens-bank-redesign/check-table.md`. It is kept locally because it is Yael's content; this public report has none of her wording. What the table shows beyond the allowed changes:
- The reps chip adds the word "חזרות" when her cell has only a number ("8-12" → "8–12 חזרות").
- "60 שנ' בסוף הסופר-סט" is shown as structure: the rest sits on the pair's last exercise.
- Several English lines are dataset names with a program prefix ("AM Flat Bench Barbell Press", "MetaBurn Plank Jack"). These are the import's unsure matches, all in Yael's review list.

## For Yael
**Review list** (76 unsure names: workout + sheet row → the name in the sheet → the exercise chosen → the other candidates): `docs/phase-reports/screens-bank-redesign/review-list-for-yael.md`. It is local only.
- The 58 created exercises are marked `needsReview`.
- An admin also sees each workout's own list inside its detail sheet ("שמות לבדיקה מהייבוא").

## Decisions to confirm
1. **Workout names over 40 characters.** A plan workout name is capped at 40 (your Oct 28 decision). The bank keeps her full name (up to 80). When a long name is copied into a plan, the plan gets the part after "גרסה B:" if that fits; otherwise the full name, and the builder shows the length issue. Keep, or raise the plan limit?
2. **Tab colors.** Each workout's tab and header now take that workout's own identity color, as in the prototype. A multi-week plan keeps the week color (your Nov 10 decision).
3. **Contrast deviations from the prototype:**
   - The chosen home option is an orange tint with a ring, not white on orange.
   - Icons on a tint use the tone's ink color.
   - The "full body" blue uses the solid / ink blue pair.
   - The contrast audit passes.
4. **Warm-up switch.** It appears when a published warm-up exists for that place. Until you publish the two imported warm-ups, coaches don't see it.

## Dev state
- 35 Sistem workouts in the dev database, all **drafts**: open them as admin in "בנק אימונים" → "של Sistem" and press "פרסום לכל המאמנות".
- No publish was done. Screenshots used temporary "שלי" copies under coach@sistem.dev; they have been deleted.
- The test6 draft the builder shots changed has been restored.

## Production (run yourself, after Yael's review)
Run from the repo root. Both need `docs/reference/workout-bank/*.xlsx` on the machine and `apps/server/.env.prod`.
```
npm run import:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote
npm run import:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote --apply
```
- The first command is a read-only dry run. It writes the report and the review list to `apps/server/data/processed/`.
- The second writes: the missing exercises (`needsReview`), the 35 workouts as **drafts**, and the home tags.
- To rebuild drafts that are not yet published, add `--replace-drafts`. Published workouts are never touched.
- Then publish each workout in the dashboard (admin → detail sheet → "פרסום לכל המאמנות").

## Screenshots — `docs/phase-reports/screens-bank-redesign/` (1440 + 390)
- **Before**:
  - `before-bank` / `before-detail` / `before-builder-bank`: the step-1 preview;
  - `before-builder`: the real builder and the old phone header.
- **After**:
  - `after-bank`, `after-bank-home` (home → "עם ציוד ביתי");
  - `after-detail-gym` (gym lower option 2), `after-detail-upper` (version A, with the superset), `after-detail-emom` (circuit card);
  - `after-builder-full` (a bank workout added in the builder; the phone shot also shows the fixed header);
  - `after-editor-full` (her own bank workout).

## Copy (DRAFT — prototype wording where it had it)
| he | en |
|---|---|
| בנק אימונים · אימונים מוכנים להוספה לתוכנית — ואפשר לערוך כל אחד. · הוספת אימון חדש · של Sistem · שלי · רמה ומשך · חיפוש אימון או תרגיל | Workout bank · … · Add a new workout · Sistem · Mine · Level & length · Search a workout or exercise |
| הכול · חדר כושר · בית · בלי ציוד · משקל גוף · עם ציוד ביתי · מתחילות · מתקדמות · כל רמה · עד 25 דק׳ · 25–40 דק׳ · 40+ דק׳ | All · Gym · Home · No equipment · bodyweight · Home equipment · Beginners · Advanced · Any level · … |
| תרגילים · דקות · סטים · חימום דינמי לפני האימון · התרגילים · או: {name} · הוספה לאימון · שכפול ועריכה · {work} עבודה · {rest} מנוחה | exercises · minutes · sets · Dynamic warm-up first · Exercises · Or: {name} · Add to workout · Duplicate & edit |
| מהבנק · אימון מוכן — מעתיקים ועורכים · מבנק האימונים · שמירה לבנק שלי · החלפה: {name} · תרגיל / סטים / חזרות / מנוחה · הוספת תרגיל | From the bank · … · From the workout bank · Save to my bank · Swap: {name} · Exercise / Sets / Reps / Rest · Add exercise |
| לאיזו מתאמנת להוסיף? · אימון חדש לבנק · עריכת אימון בבנק · שמירה · פרסום לכל המאמנות · טיוטה — רק את רואה אותה | Add for which trainee? · New bank workout · Edit bank workout · Save · Publish to all coaches · Draft — only you see it |

## Files changed
- **Server**:
  - Added: `workoutBank/{constants,service,controller,routes,validation,Stats}`, `import/workoutBankBuild.ts`, `import/workoutBankApply.ts`, `__tests__/workoutBankApi.test.ts`.
  - Modified: the template model + types; plan constants / types / schema / validation / service / builder service (bank fields); exercise model (tags, needsReview); coach + admin routes; i18n catalogs; the import script + cell parser.
- **Shared**: `types` (bank + plan exercise fields), `api-client/workoutBankApi.ts`, `shared/bankDisplay.ts` + `copy.bank`, tokens (`domains/workoutBank.css`, `--border-width-dashed`, `--space-top-line-rows`).
- **Dashboard**:
  - New `features/workoutBank`, plus the route and nav item.
  - Modified: `SideSheet` (hero / className), `TopLine` (phone bar), icons, and the plan builder (tabs, hero, rows, card, add menu, start cards, editor wiring, draft model, drag hook, variant panel / library without a trainee).
  - Changed the trainees flow so "add from the bank" carries through to the builder; `globals.css` gives each workout color the text color that sits on it.
- **Mobile**: plan exercise lists, cards, the up-next card, the preview sheet and the interval timeline show the coach's name for the exercise first.
- **Docs**: PRD §6 (workout bank decisions), this report, the prototype file.

## Dependencies
None.

## Checks
- Server tests: 848 / 848.
- Copy parity: 80 / 80.
- `npm run lint`: old warnings only; the i18n audit and the contrast audit are clean.
- Type checks pass for server, dashboard and mobile; the dashboard production build passes.

## Known issues / TODOs
- **Live workout session (phone):** still shows the library name. It reads names from the workout log, not the plan; a follow-up is to pass `label` into the session.
- **Ranges / per side / leftover text on the trainee's phone:** the trainee screens still show the low end (e.g. "8", not "8–12") and don't show "לכל רגל" or her bracket notes yet.
- **AMRAP:** imported as rounds (4 blocks, rest after the last station); her rule is in the workout note. The player has no AMRAP timer yet.
- **Bank editor:** shows the builder's day chip and × / ⋯ menu, which do nothing there.
- **Not built yet** (from step 1): "home first" ordering by the trainee's equipment, the exercise-library home filter and favorites ("הסל שלי"), and the template choice in new-plan step 2.

## Suggested commits
```
git add -A -- packages/types apps/server
git commit -m "feat(server): workout bank - template bank fields, coach and admin API, verbatim sheet import with apply, plan exercise bank fields"
git add -A -- packages/shared packages/api-client
git commit -m "feat(shared): workout bank labels, prescription chips and api calls"
git add -A -- packages/tokens
git commit -m "feat(tokens): workout bank tones and sizes, dashed border, top line row gap"
git add -A -- apps/dashboard/src/components/layout/TopLine
git commit -m "fix(dashboard): phone header - logo and menu on their own bar, the page path below"
git add -A -- apps/dashboard
git commit -m "feat(dashboard): workout bank page, detail sheet, editor and bank workouts in the plan builder"
git add -A -- apps/mobile
git commit -m "feat(mobile): plan screens show the coach's own exercise name"
git add -A -- docs/PRD.md docs/phase-reports/bank-redesign.md docs/design/coach-workout-bank.html
git commit -m "docs: workout bank report, PRD decisions and the approved prototype"
```
