import { fill, rematchSlots, withoutHiddenSlots } from '@sistem/shared';
import { planBuilderCopy } from './copy';
import { workoutLetter } from './data/workoutLetters';
import type { BankTemplate, CoachPlan, ExerciseFacts, PlanExercise, PlanExerciseInput, PlanWorkout, PlanWorkoutInput, SavePlanPayload, SetType, WorkoutTypeConfig } from '@sistem/types';
import type { DraftExercise, DraftKeys, DraftSetTarget, DraftTargets, DraftWorkout, PlanDraft } from './types';
import { DEFAULT_REPS, DEFAULT_SETS } from './data/planDefaults';
import { WORKOUT_TITLE_MAX } from './hooks/useWorkoutTitle';
import { DEFAULT_CARDIO_SPORT, copySteps, presetSteps } from '../cardio/data/cardioPresets';

// Pure functions over the editable plan. No rule about what a valid plan is lives
// here — the server decides that and answers with issues.

export function newKey(): string {
  return crypto.randomUUID();
}

export function draftExerciseFrom(exercise: PlanExercise): DraftExercise {
  return {
    key: newKey(),
    id: exercise.id,
    exerciseId: exercise.exerciseId,
    facts: exercise.exercise,
    mode: exercise.durationSec !== undefined && exercise.reps === undefined ? 'time' : 'reps',
    sets: exercise.sets,
    reps: exercise.reps,
    repsMax: exercise.repsMax,
    durationSec: exercise.durationSec,
    targetWeight: exercise.targetWeight,
    restSec: exercise.restSec,
    notes: exercise.notes ?? '',
    supersetGroup: exercise.supersetGroup ?? '',
    setTargets: exercise.setTargets?.map((target) => ({ key: newKey(), ...target })) ?? null,
    interval: exercise.interval ?? false,
    slotId: exercise.slotId,
    progression: exercise.progression,
    label: exercise.label,
    setsMin: exercise.setsMin,
    restMaxSec: exercise.restMaxSec,
    durationMaxSec: exercise.durationMaxSec,
    repsUnit: exercise.repsUnit,
    perSide: exercise.perSide,
    targetNote: exercise.targetNote,
    alternatives: exercise.alternatives?.map((alternative) => ({ exerciseId: alternative.exerciseId, label: alternative.label, facts: alternative.exercise })),
  };
}

export function draftWorkoutFrom(workout: PlanWorkout): DraftWorkout {
  return {
    key: newKey(),
    id: workout.id,
    title: workout.title,
    dayOfWeek: workout.dayOfWeek,
    notes: workout.notes ?? '',
    workoutType: workout.workoutType,
    hiddenSlotIds: workout.hiddenSlotIds,
    bankTemplateId: workout.bankTemplateId,
    bankSubcategory: workout.bankSubcategory,
    ...(workout.kind === 'cardio' && workout.cardio ? { kind: 'cardio' as const, cardio: workout.cardio } : {}),
    ...(workout.kind === 'external' ? { kind: 'external' as const } : {}),
    exercises: workout.exercises.map(draftExerciseFrom),
  };
}

export function draftFromPlan(plan: CoachPlan): PlanDraft {
  return {
    notes: plan.notes ?? '',
    aiRecommendationId: plan.aiRecommendationId,
    splitId: plan.splitId,
    workouts: plan.workouts.map(draftWorkoutFrom),
  };
}

/**
 * A bank workout copied into the plan as a new workout (no ids — the server stores it as new). With the
 * warm-up, its stations come first, as their own circuit (a letter the workout does not use yet).
 */
export function bankWorkoutToDraft(template: BankTemplate, withWarmup: boolean): DraftWorkout {
  const workout = draftWorkoutFrom(template.workout);
  const fresh = (exercise: DraftExercise): DraftExercise => ({ ...exercise, id: undefined, key: newKey() });
  let warmup: DraftExercise[] = [];
  if (withWarmup && template.warmup) {
    const used = new Set(workout.exercises.map((exercise) => exercise.supersetGroup));
    const letter = ['W', 'WU', 'Z'].find((candidate) => !used.has(candidate)) ?? 'W';
    warmup = draftWorkoutFrom(template.warmup.workout).exercises.map((exercise) => fresh({ ...exercise, supersetGroup: letter }));
  }
  return {
    ...workout,
    id: undefined,
    title: planTitleFor(template),
    dayOfWeek: undefined,
    bankTemplateId: template.id,
    bankSubcategory: template.subcategory,
    exercises: [...warmup, ...workout.exercises.map(fresh)],
  };
}

/**
 * A plan workout's name is at most 40 characters (owner, 2026-10-28); a bank name can be longer. The full name
 * when it fits; else the part after her "גרסה B:" start when that fits; else the full name (the builder then
 * shows the length issue and she shortens it herself).
 */
export function planTitleFor(template: Pick<BankTemplate, 'title' | 'kicker'>): string {
  if (template.title.length <= WORKOUT_TITLE_MAX) return template.title;
  const prefix = template.kicker ? `${template.kicker}:` : null;
  const rest = prefix && template.title.startsWith(prefix) ? template.title.slice(prefix.length).trim() : null;
  return rest && rest.length <= WORKOUT_TITLE_MAX ? rest : template.title;
}

/** One tap: the alternative becomes the exercise and the exercise one of its alternatives (targets, tip and slot stay). */
export function swapToAlternative(exercise: DraftExercise, alternativeIndex: number): DraftExercise {
  const alternative = exercise.alternatives?.[alternativeIndex];
  if (!alternative) return exercise;
  const previous = { exerciseId: exercise.exerciseId, label: exercise.label, facts: exercise.facts };
  const alternatives = [...(exercise.alternatives ?? [])];
  alternatives[alternativeIndex] = previous;
  return { ...exercise, exerciseId: alternative.exerciseId, facts: alternative.facts, label: alternative.label, alternatives };
}

function exerciseToInput(exercise: DraftExercise): PlanExerciseInput {
  const common = {
    id: exercise.id,
    exerciseId: exercise.exerciseId,
    notes: exercise.notes.trim() || undefined,
    supersetGroup: exercise.supersetGroup || undefined,
    interval: exercise.interval || undefined,
    slotId: exercise.slotId,
    progression: exercise.progression,
    label: exercise.label,
    repsUnit: exercise.repsUnit,
    perSide: exercise.perSide,
    targetNote: exercise.targetNote,
    alternatives: exercise.alternatives?.map(({ exerciseId, label }) => ({ exerciseId, label })),
  };

  if (exercise.setTargets) {
    return {
      ...common,
      setTargets: exercise.setTargets.map(({ type, reps, repsMax, durationSec, targetWeight, restSec }) => ({
        type,
        reps,
        repsMax,
        durationSec,
        targetWeight,
        restSec,
      })),
    };
  }

  return {
    ...common,
    sets: exercise.sets,
    // Simple mode counts reps or seconds, never both.
    reps: exercise.mode === 'reps' ? exercise.reps : undefined,
    repsMax: exercise.mode === 'reps' ? exercise.repsMax : undefined,
    durationSec: exercise.mode === 'time' ? exercise.durationSec : undefined,
    targetWeight: exercise.targetWeight,
    restSec: exercise.restSec,
    // A range keeps its top only while it is still above the low end she may have edited.
    setsMin: exercise.setsMin !== undefined && exercise.sets !== undefined && exercise.setsMin < exercise.sets ? exercise.setsMin : undefined,
    restMaxSec: exercise.restMaxSec !== undefined && exercise.restSec !== undefined && exercise.restMaxSec > exercise.restSec ? exercise.restMaxSec : undefined,
    durationMaxSec:
      exercise.mode === 'time' && exercise.durationMaxSec !== undefined && exercise.durationSec !== undefined && exercise.durationMaxSec > exercise.durationSec
        ? exercise.durationMaxSec
        : undefined,
  };
}

/** One workout as the save payload has it (also "שמירה לבנק שלי"). */
export function workoutToInput(workout: DraftWorkout, index: number): PlanWorkoutInput {
  return toPayload({ notes: '', workouts: [workout] }).workouts.map((input) => ({ ...input, title: workout.title.trim() || workoutLetter(index) }))[0];
}

export function toPayload(draft: PlanDraft): SavePlanPayload {
  return {
    notes: draft.notes.trim() || undefined,
    aiRecommendationId: draft.aiRecommendationId ?? null,
    splitId: draft.splitId ?? null,
    workouts: draft.workouts.map((workout, index) => ({
      id: workout.id,
      // A name is required: a cleared field saves as its place's letter ("B") — workouts are never numbered.
      title: workout.title.trim() || workoutLetter(index),
      dayOfWeek: workout.dayOfWeek,
      notes: workout.notes.trim() || undefined,
      workoutType: workout.workoutType,
      ...(workout.workoutType && workout.hiddenSlotIds?.length ? { hiddenSlotIds: workout.hiddenSlotIds } : {}),
      ...(workout.kind === 'cardio' && workout.cardio ? { kind: 'cardio' as const, cardio: workout.cardio } : {}),
      ...(workout.kind === 'external' ? { kind: 'external' as const } : {}),
      ...(workout.bankTemplateId && !workout.kind ? { bankTemplateId: workout.bankTemplateId } : {}),
      ...(workout.bankSubcategory && !workout.kind ? { bankSubcategory: workout.bankSubcategory } : {}),
      exercises: workout.kind === 'external' ? [] : workout.exercises.map(exerciseToInput),
    })),
  };
}

export function keysOf(draft: PlanDraft): DraftKeys {
  return draft.workouts.map((workout) => ({ key: workout.key, exercises: workout.exercises.map((exercise) => exercise.key) }));
}

/**
 * Gives new items the ids the server stored for them. `sentKeys` is the draft as it
 * was sent (the response has the same order), so this also works on a draft that was
 * edited while the save was on its way.
 */
export function assignSavedIds(draft: PlanDraft, sentKeys: DraftKeys, saved: CoachPlan): PlanDraft {
  const ids = new Map<string, string>();
  sentKeys.forEach((sentWorkout, workoutIndex) => {
    const savedWorkout = saved.workouts[workoutIndex];
    if (!savedWorkout) return;
    ids.set(sentWorkout.key, savedWorkout.id);
    sentWorkout.exercises.forEach((exerciseKey, exerciseIndex) => {
      const savedExercise = savedWorkout.exercises[exerciseIndex];
      if (savedExercise) ids.set(exerciseKey, savedExercise.id);
    });
  });

  return {
    ...draft,
    workouts: draft.workouts.map((workout) => ({
      ...workout,
      id: ids.get(workout.key) ?? workout.id,
      exercises: workout.exercises.map((exercise) => ({ ...exercise, id: ids.get(exercise.key) ?? exercise.id })),
    })),
  };
}

/** `title`: the type's label (or a placeholder she is expected to rename — a workout needs a title). */
export function newWorkout(title: string, workoutType?: string): DraftWorkout {
  return { key: newKey(), title, notes: '', workoutType, exercises: [] };
}

/** A cardio workout of the week: the default preset ("אינטרוולים 1:1"); its day and note are the workout's own. */
export function newCardioWorkout(title: string): DraftWorkout {
  return { key: newKey(), title, notes: '', kind: 'cardio', cardio: { sport: DEFAULT_CARDIO_SPORT, metric: 'rpe', steps: presetSteps(DEFAULT_CARDIO_SPORT) }, exercises: [] };
}

/** An external workout (Dec 22): a title (e.g. "פילאטיס בסטודיו") + an optional day / note, no exercises. */
export function newExternalWorkout(title: string): DraftWorkout {
  return { key: newKey(), title, notes: '', kind: 'external', exercises: [] };
}

export function newExercise(facts: ExerciseFacts, slotId?: string): DraftExercise {
  return {
    slotId,
    key: newKey(),
    exerciseId: facts.id,
    facts,
    mode: 'reps',
    sets: DEFAULT_SETS,
    reps: DEFAULT_REPS,
    notes: '',
    supersetGroup: '',
    setTargets: null,
    interval: false,
  };
}

/** A copy that the server will store as new items (no ids). */
export function duplicateWorkout(workout: DraftWorkout): DraftWorkout {
  return {
    ...workout,
    key: newKey(),
    id: undefined,
    // Fresh block ids too, so the copy's blocks never share keys with the original's.
    cardio: workout.cardio ? { ...workout.cardio, steps: copySteps(workout.cardio.steps) } : undefined,
    exercises: workout.exercises.map((exercise) => ({
      ...exercise,
      key: newKey(),
      id: undefined,
      setTargets: exercise.setTargets?.map((target) => ({ ...target, key: newKey() })) ?? null,
    })),
  };
}

function targetsOf(source: DraftTargets): DraftTargets {
  const { reps, repsMax, durationSec, targetWeight, restSec } = source;
  return { reps, repsMax, durationSec, targetWeight, restSec };
}

export function newSetTarget(type: SetType, copyFrom?: DraftTargets): DraftSetTarget {
  return { key: newKey(), type, ...(copyFrom ? targetsOf(copyFrom) : {}) };
}

/** Simple → per-set: one working row per set, pre-filled with the simple values. */
export function toPerSetTargets(exercise: DraftExercise): DraftSetTarget[] {
  const simple: DraftTargets = {
    reps: exercise.mode === 'reps' ? exercise.reps : undefined,
    repsMax: exercise.mode === 'reps' ? exercise.repsMax : undefined,
    durationSec: exercise.mode === 'time' ? exercise.durationSec : undefined,
    targetWeight: exercise.targetWeight,
    restSec: exercise.restSec,
  };
  return Array.from({ length: Math.max(1, exercise.sets ?? 1) }, () => newSetTarget('working', simple));
}

/**
 * Per-set → simple: the per-set values are dropped; the first working set (or the
 * first set) becomes the value for every set.
 */
export function toSimpleTargets(exercise: DraftExercise): DraftExercise {
  const targets = exercise.setTargets ?? [];
  const base = targets.find((target) => target.type === 'working') ?? targets[0];
  if (!base) return { ...exercise, setTargets: null };
  return {
    ...exercise,
    ...targetsOf(base),
    mode: base.durationSec !== undefined && base.reps === undefined ? 'time' : 'reps',
    sets: targets.length,
    setTargets: null,
  };
}

/** Every set counts seconds, none counts reps — what Interval mode needs. */
export function isTimedExercise(exercise: DraftExercise): boolean {
  if (exercise.setTargets) {
    return exercise.setTargets.length > 0 && exercise.setTargets.every((t) => t.durationSec !== undefined && t.reps === undefined);
  }
  return exercise.mode === 'time';
}

/**
 * Turns Interval on / off for one exercise — and for the rest of its superset, since a
 * circuit runs as one interval timer (all or none).
 */
export function setIntervalFlag(exercises: DraftExercise[], key: string, interval: boolean): DraftExercise[] {
  const group = exercises.find((exercise) => exercise.key === key)?.supersetGroup ?? '';
  return exercises.map((exercise) =>
    exercise.key === key || (group !== '' && exercise.supersetGroup === group) ? { ...exercise, interval } : exercise,
  );
}

/**
 * Phase 12b: a typed workout lists its exercises by slot (the type's order), "Other" last —
 * a stable sort, so the order inside a slot stays hers.
 */
export function orderBySlots(exercises: DraftExercise[], type: WorkoutTypeConfig | undefined): DraftExercise[] {
  if (!type) return exercises;
  const rank = (exercise: DraftExercise) => {
    const index = type.slots.findIndex((slot) => slot.id === exercise.slotId);
    return index === -1 ? type.slots.length : index;
  };
  return exercises.map((exercise, index) => ({ exercise, index })).sort((a, b) => rank(a.exercise) - rank(b.exercise) || a.index - b.index).map(({ exercise }) => exercise);
}

/** Changes a workout's type: exercises keep / find a slot that fits them (rematchSlots), the rest go to "Other". */
export function changeWorkoutType(workout: DraftWorkout, type: WorkoutTypeConfig | undefined): DraftWorkout {
  const slots = rematchSlots(
    workout.exercises.map((exercise) => ({ slotId: exercise.slotId, patterns: exercise.facts?.patterns })),
    type,
  );
  const exercises = workout.exercises.map((exercise, index) => ({ ...exercise, slotId: slots[index] }));
  // A new type brings its own suggestions: none of them is removed yet.
  return { ...workout, workoutType: type?.id, hiddenSlotIds: undefined, exercises: orderBySlots(exercises, type) };
}

/** Adds an exercise to a workout: into `slotId`, else the first shown slot that fits it, else "Other". */
export function addExerciseToWorkout(workout: DraftWorkout, facts: ExerciseFacts, type: WorkoutTypeConfig | undefined, slotId?: string): DraftWorkout {
  let slot = slotId;
  if (!slot && type) {
    const all = [...workout.exercises.map((exercise) => ({ slotId: exercise.slotId, patterns: exercise.facts?.patterns })), { patterns: facts.patterns }];
    slot = rematchSlots(all, withoutHiddenSlots(type, workout.hiddenSlotIds))[all.length - 1];
  }
  return { ...workout, exercises: orderBySlots([...workout.exercises, newExercise(facts, slot)], type) };
}

/** Takes one exercise out of a workout (the row's "Remove exercise"). */
export function removeExercise(workout: DraftWorkout, exerciseKey: string): DraftWorkout {
  return { ...workout, exercises: workout.exercises.filter((exercise) => exercise.key !== exerciseKey) };
}

/**
 * After a workout left the week (or came back with "Undo"): a workout still called by its default
 * name for its old place ("Workout 3", in either language) takes the default name of its new place.
 * A name the coach wrote is never touched; a workout not in `before` keeps its name.
 */
export function renumberDefaultTitles(before: DraftWorkout[], after: DraftWorkout[], defaultTitles: ((n: number) => string)[]): DraftWorkout[] {
  const oldIndexes = new Map(before.map((workout, index) => [workout.key, index]));
  return after.map((workout, index) => {
    const from = oldIndexes.get(workout.key);
    if (from === undefined || from === index) return workout;
    const isDefault = defaultTitles.some((title) => workout.title.trim() === title(from + 1));
    // The default of the new place is always its letter (the first entry).
    return isDefault ? { ...workout, title: defaultTitles[0](index + 1) } : workout;
  });
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/**
 * A hint while editing (the server enforces this on publish): a superset label used
 * by one exercise only, by exercises that are not next to each other, or a circuit
 * where only some exercises are Interval.
 */
export function supersetWarnings(exercises: DraftExercise[], copy: (typeof planBuilderCopy)['he']): Map<string, string> {
  const positions = new Map<string, number[]>();
  exercises.forEach((exercise, index) => {
    if (!exercise.supersetGroup) return;
    positions.set(exercise.supersetGroup, [...(positions.get(exercise.supersetGroup) ?? []), index]);
  });

  const warnings = new Map<string, string>();
  for (const [group, indexes] of positions) {
    if (indexes.length < 2) {
      warnings.set(exercises[indexes[0]].key, fill(copy.supersetTooSmall, { group }));
      continue;
    }
    indexes.forEach((position, i) => {
      if (i > 0 && position !== indexes[i - 1] + 1) {
        warnings.set(exercises[position].key, fill(copy.supersetNotAdjacent, { group }));
      }
    });
    const mixed = indexes.find((position) => !exercises[position].interval);
    if (mixed !== undefined && indexes.some((position) => exercises[position].interval)) {
      warnings.set(exercises[mixed].key, fill(copy.supersetIntervalMixed, { group }));
    }
  }
  return warnings;
}
