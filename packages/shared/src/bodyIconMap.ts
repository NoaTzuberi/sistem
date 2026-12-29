import type { BankSubcategory } from '@sistem/types';
import type { BodyIconId } from './bodyIcons';

// THE one map from a workout's type to its body-region icon (bodyIcons.ts) — the bank's types, and the
// plan builder's workout types (Phase 12b ids). Back is its own icon, never the upper-body one.

const BY_SUBCATEGORY: Record<BankSubcategory, BodyIconId> = {
  lower: 'lower',
  legs: 'lower',
  upper: 'upper',
  back: 'back',
  full_body: 'full',
  glutes: 'glutes',
  core: 'core',
  aerobic: 'aerobic',
  warmup: 'warmup',
};

const BY_WORKOUT_TYPE: Record<string, BodyIconId> = {
  full_body: 'full',
  upper: 'upper',
  lower: 'lower',
  lower_glute: 'glutes',
  push: 'upper',
  pull: 'back',
  legs: 'lower',
  abc_a: 'upper',
  abc_b: 'lower',
  abc_c: 'upper',
};

export function bodyIconForSubcategory(subcategory: BankSubcategory | 'all'): BodyIconId | null {
  return subcategory === 'all' ? null : BY_SUBCATEGORY[subcategory];
}

/** A plan workout's icon: its bank type, else its workout type, a cardio workout's pulse; null = none known. */
export function bodyIconForWorkout(workout: { bankSubcategory?: BankSubcategory; workoutType?: string; kind?: string }): BodyIconId | null {
  if (workout.kind === 'cardio') return 'aerobic';
  if (workout.bankSubcategory) return BY_SUBCATEGORY[workout.bankSubcategory];
  return (workout.workoutType && BY_WORKOUT_TYPE[workout.workoutType]) || null;
}
