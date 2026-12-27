# Workout bank — step 1: import dry run + preview (Dec 23)

## Summary
- A read-only import script parses the coach's 3 spreadsheets (7 sheets) into **35 workouts = 33 + 2 warm-ups**:
  gym 11 (lower 4 · upper 3 · full body 4), home bodyweight 11 + warm-up, home gear 11 + warm-up.
- Exercise names were matched against the dev library (2,893 exercises, read-only): **195 English names → 87 matched,
  76 unsure, 32 to create; 27 options are Hebrew-only** (no English in the sheet — mostly warm-up moves).
- Static preview `docs/design-preview/workout-bank.html` (bank page, home filters, cards, detail sheet with alternatives /
  supersets / EMOM / AMRAP, "+ אימון" → "מהבנק", the copied workout with one-tap swap). Nothing is written to any database.
- The `--apply` step (models, API, UI) waits for "approved".

## Where the details are (local only — her content is never committed)
- Full lists (every workout, every match / candidate, Hebrew-only names): `docs/phase-reports/screens-workout-bank/dry-run-tables.md`
- Raw parse: `apps/server/data/processed/workout-bank-dry-run.json`
- Screenshots (1440 + iPhone 390 @2x): `docs/phase-reports/screens-workout-bank/` — `bank`, `bank-home-bodyweight`, `bank-home-gear`,
  `detail-gym-alternatives`, `detail-superset-optional`, `detail-emom`, `detail-amrap`, `detail-home-warmup`, `builder-menu`,
  `builder-bank`, `builder-added`, plus `bank-en`, `detail-emom-en`.

## How the sheets are read
- The "d-m" date cells are rendered with their format: 46366 → "10-12", 46364 → "8-12", 46303 → "8-10", 46301 → "6-10",
  46083 → "2-3" (tested).
- Units: sets / סבבים / בלוקים; reps ranges; "לכל רגל / צד / כיוון / אות / תרגיל" → per side; "צעדים" and "טפיחות" units;
  "שנ'" / "שניות" → time; rest ranges, "ללא" = 0, "בסוף הסופר-סט" / "בין בלוקים".
- Names: the English in brackets is matched; "A / B" expands ("Lying / Seated Leg Curl" → two names); "(English) או …" = an
  alternative; "A + B" in one row = a pair (the arm supersets, two moves in one row).
- Circuits from the section titles: EMOM = 6 rounds × 4 stations, 40 s work / 20 s rest, 24 min; AMRAP = 4 blocks × 4 min,
  60 s between blocks; warm-up = 6 × 60 s, no rest.

## Rows I could not fully place (11)
- Gym upper A / B / C, the optional arm superset: **sets "2-3"** (a range — plans store one number).
- Kept as the coach's note, not a second target: "12-15 חזרות (או 30 שניות)", "8-10 לכל רגל (או 12 גובלט)",
  "12 לכל צד (או 30-45 שנ')", "16-20 טפיחות (8-10 לכל צד)", "40 שנ' (20 שנ' לכל רגל)" ×2.
- AMRAP "כמה שיותר סבבים ב-4 דק'" (×2): read as the AMRAP rule, the player has no AMRAP mode yet.
- One wrong-looking match: "Banded Good Morning / Deadlift" → a plain "Deadlift" (the sheet means a banded deadlift).

## Model I recommend (audit of what exists)
The plan workout schema (`planWorkout.schema.ts`) already covers most of the sheets: rep ranges, timed sets, notes,
`supersetGroup`, and **interval** (rounds × work / rest, also for a whole superset — the trainee player times it). So:
- **Extend the existing `Template` model** (type `workout`, already uses the plan workout schema and copies into a plan as is)
  with `scope` system | coach, `status` draft | published, `location`, `homeEquipment`, `subcategory`, `focus[]`, `level`,
  `equipment[]`, `durationMin`, `source` — instead of a parallel WorkoutTemplate with its own block types.
- Add to the shared plan exercise (coach-only, so plans keep them too): `alternatives[]` (exercise ids → one-tap swap),
  `perSide`, `repsUnit` (reps | steps | taps), `restMaxSec` (rest ranges).
- EMOM / warm-up = interval supersets (player works today). **AMRAP needs a new player mode** (a block timer + a rounds count).
- Exercises: `tags` (`bodyweight`, `home_friendly`) + `needsReview` for the created ones; favorites ("הסל שלי") = a per-coach list.

## Questions before I build (please answer with "approved")
1. **Model**: extend `Template` + the plan exercise fields above (recommended), or a separate WorkoutTemplate collection?
2. **Names trainees see**: her Hebrew wording from the sheet, or the library exercise name? (Recommended: her Hebrew label
   stored on the template / plan exercise, the library name shown small to the coach. Today plans show library names.)
3. **AMRAP**: build the player mode now, or import the 2 AMRAP workouts as interval rounds for now?
4. **Sets "2-3"** (arm supersets): import as 2, 3, or add a sets range?
5. **Unsure 76 / create 32 / Hebrew-only 27**: OK if the import picks the top candidate for "unsure" (marked for review in
   the admin), creates the rest as system exercises with `needsReview`, and I propose English names for the Hebrew-only
   ones in the review list? Or do you want to go through the list first?
6. Warm-up moves (12): create them as exercises, or allow text-only warm-up stations (no library exercise)?

## Copy (DRAFT — Hebrew primary, placeholder until the owner sends wording)
| he | en |
|---|---|
| בנק אימונים · אימונים מוכנים — מוסיפים לתוכנית ומתאימים לכל מתאמנת · אימון חדש לבנק · של Sistem · שלי | Workout bank · Ready workouts — add them to a plan and adjust for each trainee · New bank workout · Sistem · Mine |
| איפה · הכל · חדר כושר · בית · בלי ציוד · משקל גוף · עם ציוד ביתי · גומיות, TRX, משקולות, בקבוקי מים | Where · All · Gym · Home · No equipment · bodyweight · Home equipment · Bands, TRX, dumbbells, water bottles |
| סוג · רמה · חדשה · מנוסה · לכל רמה · משך · עד 25 דק' · 25–40 דק' · 40+ דק' · ציוד · {n} אימונים | Type · Level · New · Experienced · Any level · Length · Up to 25 min · 25–40 min · 40+ min · Equipment · {n} workouts |
| משקל גוף · מתאים לבית · בית · ציוד ביתי · תרגילים · דק' | Bodyweight · home-friendly · Home · equipment · exercises · min |
| הוספה לאימון · שכפול ועריכה · חלופות: · סופר-סט · אופציונלי · חימום דינמי לפני האימון · 6 דק' · 6 תנועות של דקה | Add to workout · Duplicate & edit · Alternatives: · Superset · Optional · Dynamic warm-up first · 6 min · six 1-minute moves |
| סבבים · שנ' עבודה · שנ' מנוחה · בלוקים · דק' לבלוק · מנוחה בין בלוקים · כמה שיותר סבבים בכל בלוק · סבב אחד = כל התחנות ברצף | rounds · s work · s rest · blocks · min per block · rest between blocks · As many rounds as possible per block · One round = every station in a row |
| מהבנק · אימון מוכן — מעתיקים ועורכים · בנייה חופשית · אימון כוח ריק · AI · טיוטה לפי השאלון שלה | From the bank · A ready workout — copy and edit · Build freely · An empty strength workout · AI · A draft from her questionnaire |
| בחירה מהבנק · לפי השאלון: מתאמנת בבית · גומיות ומשקולות — אימוני בית ראשונים · הועתק מהבנק · {name} · החלפה: {name} · שמירה לבנק שלי | Pick from the bank · From her questionnaire: trains at home · bands and dumbbells — home workouts first · Copied from the bank · {name} · Swap: {name} · Save to my bank |

## Proposed tokens (new file `domains/workoutBank.css`)
One tone per subcategory (tint → white card gradient, solid icon tile): lower / glutes / legs = pink, upper / back / core =
purple, full body = blue, aerobic = orange (ink icon — orange has no solid), warm-up = cherry; the bodyweight mark =
tint-orange + ink-orange; home gear = tint-blue + ink-blue. Pressed chips use the one ink style. 7 small equipment icons
(barbell, smith, machines, cables, bands, loop band, TRX, bottles, bench) proposed for the dashboard icon set.

## Files changed
- **Added**: `apps/server/src/features/workoutBank/import/{xlsxReader,workoutBankCells,workoutBankSheets,workoutBankMatch}.ts`,
  `workoutBank/scripts/importWorkoutBank.ts`, `workoutBank/__tests__/workoutBankImport.test.ts`, this report.
- **Modified**: `apps/server/package.json` (script `import:workout-bank`), `exerciseFamilies/exerciseFamilyGrouping.ts`
  (`stripSourcePrefixes` exported for the matcher).
- Local only (gitignored): the preview + its generated data file, screenshots, the tables, the dry-run JSON.

## Dependencies
None (the .xlsx reader uses node:zlib; screenshots used a scratch-folder Playwright with the installed Chrome).

## How to test
- `npm run import:workout-bank -w @sistem/server -- --no-db` (parse only) · `-- --allow-remote` (dev database, read-only matching).
  `--apply` refuses for now; a database that looks like production needs both `--env-file .env.prod` and `--allow-remote`.
- `npx vitest run src/features/workoutBank` in `apps/server` (8 tests) · server type check clean.
- Open `docs/design-preview/workout-bank.html?view=bank` (also `bank-home`, `detail&id=w1`, `detail&id=w17`, `builder-menu`,
  `builder-bank`, `builder-added`, `&lang=en`).

## Suggested commits
```
git add -A -- apps/server/src/features/workoutBank apps/server/package.json apps/server/src/features/exerciseFamilies/exerciseFamilyGrouping.ts
git commit -m "feat(server): workout-bank import dry run - xlsx reader, sheet and unit parsers, library matching"
git add -A -- docs/phase-reports/workout-bank-step1.md
git commit -m "docs: workout bank step 1 report"
```
