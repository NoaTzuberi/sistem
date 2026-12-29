# Workout bank — publish on import, idempotent production run (Dec 29)

## Summary
- `import:workout-bank --publish`: the workouts it creates are **published**, so every coach sees them at once. Without the flag they are drafts, as before.
- **Idempotent:**
  - A workout is created only when its `bankKey` (file | sheet | workout) is not in the database.
  - Exercises are matched or created (`needsReview`, by a stable slug) only for the workouts being created.
  - Home tags (`bodyweight` / `home_friendly`) come from the stored import workouts and are added only where missing.
  - A second run creates, tags and changes nothing. Checked on dev (0 / 0 / 0) and in a test.
- **Coaches' own templates are never touched:** they have no `bankKey`, and `--replace-drafts` only rebuilds system drafts.
- **Dry run:** now prints exactly what `--apply` would create: workouts to create / already there, and exercises to create. It writes nothing.
- **Status (read-only):** `npm run status:workout-bank`. It shows bank workouts by scope + status, the import's share, and the created / tagged exercises.
- **"החזרה לטיוטה" (admin)** is kept. It is in each Sistem workout's detail sheet, next to "פרסום לכל המאמנות". An admin needs coach mode to open the bank: "הפעלת מצב מאמנת לחשבון שלי" on the coaches page.

## Production — run yourself, from the repo root, in this order
Needs `docs/reference/workout-bank/*.xlsx` on your machine and `apps/server/.env.prod`. Nothing here prints env values.

a. Dry run (reads only). Prints "WOULD CREATE — workouts: N as PUBLISHED, M already there; exercises: K to create":
```
npm run import:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote --publish
```
b. The real import:
```
npm run import:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote --apply --publish
```
c. Check afterwards (reads only):
```
npm run status:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote
```
Expected after (b) on a fresh production database:
- `system / published: 35`, with 2 of them warm-ups (they appear as the warm-up switch, not as cards);
- the created exercise count is printed. Production matches names against its own library, so it can differ from dev's 58.

Running (b) again changes nothing. The review list for Yael is rewritten each run at `apps/server/data/processed/workout-bank-review.md`.

## Files changed
- **Modified**:
  - `workoutBank/import/workoutBankApply.ts`: the read-only plan, the `publish` option, idempotent tags;
  - `workoutBank/scripts/importWorkoutBank.ts`: `--publish`, the dry-run counts;
  - `workoutBank/__tests__/workoutBankApi.test.ts`: a new test for publish, idempotency and coach templates staying untouched;
  - `apps/server/package.json`.
- **Added**: `workoutBank/scripts/workoutBankStatus.ts`, this report.

## Dependencies
None.

## Checks
- Server tests: 849 / 849. One earlier run had 3 test files fail to start; two re-runs were clean.
- Lint: the i18n and contrast audits are clean.
- On dev: the dry run shows 0 to create, and two `--apply` runs created and tagged nothing.

## Suggested commits
```
git add -A -- apps/server
git commit -m "feat(server): workout bank import --publish, idempotent re-runs with dry-run counts, read-only status script"
git add -A -- docs/phase-reports/bank-publish.md
git commit -m "docs: workout bank production import report"
```
