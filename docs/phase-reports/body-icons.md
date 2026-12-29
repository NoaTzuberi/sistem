# Workout-type icons → body-region icons (Dec 29)

## Summary
- The owner's icon set (`docs/design/body-icons.json`, reference `body-icons.html`) replaces the workout-type icons in the workout bank:
  - the type chips;
  - the cards;
  - the detail sheet's hero;
  - the circuit card (aerobic) and the warm-up card;
  - the plan builder's tabs and workout header.
- What each icon looks like: a faint body silhouette (30%) with the trained region solid — lower body, upper body, glutes, core, back, full body — plus aerobic (pulse) and warm-up (flame).
- **One shared set** in `@sistem/shared`:
  - `bodyIcons.ts` holds the SVGs as given, as data (24×24, currentColor). It is generated from the JSON; never hand-edit it.
  - `bodyIconMap.ts` is THE one type → icon map. **Back uses the back icon** (a bank "גב" workout, and the "pull" workout type). Legs → lower body.
- The dashboard draws them with `components/common/BodyIcon`. The mobile app has no workout-type tiles yet; when it gets them, it uses the same data and map.
- **Back's spine** (source: `stroke="var(--tile,#fff)"`) has the class `body-icon-spine`. Each tile sets `--body-icon-spine` to its own background: the fill on a solid tile, the tint on a tinted chip. So the spine always reads as a gap in the back.
- **Builder tabs:** a tab shows its body icon when the workout's type is known, otherwise its letter.
  - A bank workout knows its type through a new coach-only plan workout field, `bankSubcategory`, set when it is copied in.
  - A typed workout maps from its workout type (push / ABC A / ABC C → upper, pull → back, lower_glute → glutes, legs / ABC B → lower).
  - Cardio → aerobic.

## Small sizes
Sizes are tokens in `domains/workoutBank.css` and follow the reference (38 px icon in a 56 px tile, 22 px in a 32 px tile): a 28 px chip tile gets a 20 px icon, a 36 px tab tile 24, a 48 px card / header tile 32, the 56 px hero 38.

All 8 icons were checked at 28/20, 32/22, 36/24 on fills and tints:
- All are readable.
- Glutes (a thin band) is the smallest detail; at 20 px on a tint it is still clear.
- Back's dashed spine shows from 20 px up.

The real screens were checked too (`docs/phase-reports/screens-bank-redesign/icons-*`).

## Files changed
- **Added**: `packages/shared/src/{bodyIcons,bodyIconMap}.ts`, `apps/dashboard/src/components/common/BodyIcon/`, this report, the owner's `docs/design/body-icons.{json,html}`.
- **Modified**:
  - shared index;
  - types (`bankSubcategory`);
  - server plan types / schema / validation / builder service, and the bank service;
  - tokens (icon sizes);
  - dashboard bank chips / card / detail / circuit, builder tabs / hero / draft model;
  - the icon set: the old leg / arm / glute / core / bolt paths were removed.

## Dependencies
None.

## Checks
- Server bank + plan tests: 135 / 135.
- Lint: the i18n audit and the contrast audit are clean.
- Type checks pass for dashboard and mobile; the dashboard build passes.
- Dev test data: the temporary copies used for the screenshots were deleted.

## Suggested commits
```
git add -A -- packages/types packages/shared packages/tokens/domains/workoutBank.css apps/server
git commit -m "feat(shared): body-region icon set and the one workout-type icon map; plan workouts remember their bank type"
git add -A -- apps/dashboard
git commit -m "feat(dashboard): body-region icons on bank chips, cards, detail sheet and builder tabs"
git add -A -- docs/design/body-icons.json docs/design/body-icons.html docs/phase-reports/body-icons.md
git commit -m "docs: body-region icon set and report"
```
