import { describe, expect, it } from 'vitest';
import type { PlanExercise, ResolvedPlanSet } from '../packages/types/src';
import { blockProgress, clampRestSec, restAfter, setKey } from '../apps/mobile/src/features/workouts/data/sessionSets';
import type { SessionBlock, SessionModel, SessionSet, SetValuesByKey } from '../apps/mobile/src/features/workouts/data/sessionSets';

// Dec 22 workout player: progress by exercise, rest 45 s by default, her choices (this exercise / Settings).

function exercise(id: string, targets: Partial<ResolvedPlanSet>[]) {
  const sets: SessionSet[] = targets.map((target, setIndex) => ({
    key: setKey(id, setIndex),
    planExerciseId: id,
    setIndex,
    type: 'working',
    target: { setIndex, type: 'working', reps: 10, ...target } as ResolvedPlanSet,
    timed: false,
  }));
  return { plan: { id, resolvedSets: sets.map((set) => set.target) } as unknown as PlanExercise, sets, weightStep: 0.5 };
}

function model(blocks: SessionBlock[]): SessionModel {
  const flow = blocks.flatMap((block) => block.exercises.flatMap((entry) => entry.sets));
  return {
    blocks,
    flow,
    setByKey: new Map(flow.map((set) => [set.key, set])),
    blockIdByKey: new Map(blocks.flatMap((block) => block.exercises.flatMap((entry) => entry.sets.map((set) => [set.key, block.id] as const)))),
  };
}

const squat = exercise('squat', [{ restSec: 90 }, { restSec: 90 }, { restSec: 90 }, { restSec: 90 }]);
const row = exercise('row', [{}, {}, {}]);
const plank = exercise('plank', [{ restSec: 0 }, { restSec: 0 }]);
const workout = model([
  { id: 'b1', exercises: [squat] },
  { id: 'b2', exercises: [row] },
  { id: 'b3', exercises: [plank] },
]);
const none: SetValuesByKey = Object.fromEntries(workout.flow.map((set) => [set.key, { completed: false }]));

describe('restAfter (Dec 22)', () => {
  it("uses the coach's rest when she set one, and 45 s when she didn't", () => {
    expect(restAfter(workout, none, 'squat:0')).toBe(90);
    expect(restAfter(workout, none, 'row:0')).toBe(45);
  });

  it("her Settings default replaces the 45 s, never the coach's rest; a coach's 0 stays no rest", () => {
    expect(restAfter(workout, none, 'row:0', { defaultSec: 60 })).toBe(60);
    expect(restAfter(workout, none, 'squat:0', { defaultSec: 60 })).toBe(90);
    expect(restAfter(workout, none, 'plank:0', { defaultSec: 60 })).toBeNull();
  });

  it('"save for this exercise" wins for that exercise only, in this workout', () => {
    const choices = { overrides: { squat: 120 }, defaultSec: 60 };
    expect(restAfter(workout, none, 'squat:1', choices)).toBe(120);
    expect(restAfter(workout, none, 'row:1', choices)).toBe(60);
  });

  it('keeps her choices inside 15 s – 5 min', () => {
    expect(clampRestSec(0)).toBe(15);
    expect(clampRestSec(330)).toBe(300);
    expect(clampRestSec(60)).toBe(60);
  });
});

describe('blockProgress', () => {
  it('one segment per exercise, filled by its done sets (2 of 4 = half)', () => {
    const values = { ...none, 'squat:0': { completed: true }, 'squat:1': { completed: true }, 'row:0': { completed: true } };
    expect(blockProgress(workout, values)).toEqual([
      { id: 'b1', done: 2, total: 4 },
      { id: 'b2', done: 1, total: 3 },
      { id: 'b3', done: 0, total: 2 },
    ]);
  });
});
