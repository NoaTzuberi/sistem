import type { NameOption } from './workoutBankCells';
import type { ParsedRow, ParsedWorkout } from './workoutBankSheets';
import { estimateMinutes } from './workoutBankSheets';

/**
 * Pure: one parsed sheet workout → the bank template's fields (a plan workout + its bank place).
 * `resolve` gives the library exercise id of every name option (matched, chosen, or created).
 *
 * - Her Hebrew name is the label (the "(English)" part is the library name, shown small); other
 *   options become one-tap alternatives.
 * - Ranges keep their low end as the number the player plays (reps / time / rest) and the top as a
 *   range field; a sets range plays its top ("2-3" → 3 sets, setsMin 2).
 * - EMOM / warm-up = one interval superset (rounds × work / rest); AMRAP = a superset played as
 *   rounds (blocks), the AMRAP rule in the workout's note (the player has no AMRAP mode yet).
 */

export interface BuiltExercise {
  exerciseId: string;
  label?: string;
  alternatives?: { exerciseId: string; label?: string }[];
  sets: number;
  setsMin?: number;
  reps?: number;
  repsMax?: number;
  durationSec?: number;
  durationMaxSec?: number;
  restSec?: number;
  restMaxSec?: number;
  repsUnit?: 'steps' | 'taps';
  perSide?: string;
  notes?: string;
  supersetGroup?: string;
  interval?: boolean;
  /** Her leftover cell text, verbatim ("(או 30 שניות)", "רצופות") — shown next to the target. */
  targetNote?: string;
}

export interface BuiltTemplate {
  bankKey: string;
  name: string;
  description?: string;
  kicker?: string;
  workout: { title: string; order: 0; notes?: string; exercises: BuiltExercise[] };
  bank: {
    kicker?: string;
    location: ParsedWorkout['location'];
    homeEquipment?: ParsedWorkout['homeEquipment'];
    subcategory: NonNullable<ParsedWorkout['subcategory']>;
    focus: string[];
    level: ParsedWorkout['level'];
    equipment: string[];
    durationMin: number;
    circuit?: ParsedWorkout['circuit'];
    source: ParsedWorkout['source'];
  };
}

export type Resolve = (option: NameOption) => string;

const SUPERSET_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Her Hebrew name as written — only the spaces left where the "(English)" part was taken out are trimmed. */
export function cleanLabel(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

/** An alternative's own Hebrew wording, as written; none when it shares the main option's Hebrew (the English names it). */
function alternativeLabel(alternative: NameOption, main: NameOption): string | undefined {
  if (!alternative.he || alternative.he === main.he) return undefined;
  return cleanLabel(alternative.he);
}

/**
 * The name is kept exactly as written. "אופציה 1: …" also gives the kicker ("אופציה 1"), which the card
 * shows on its own line (the stored name still starts with it).
 */
export function splitTitle(workout: ParsedWorkout): { title: string; kicker?: string } {
  const colon = workout.title.indexOf(':');
  return colon > 0 ? { title: workout.title, kicker: workout.title.slice(0, colon).trim() } : { title: workout.title };
}

/** Her leftover cell text, verbatim, in cell order (reps / time, then sets, then rest). */
function joinNotes(...parts: (string | undefined)[]): string | undefined {
  const text = parts.filter(Boolean).join(' ').trim();
  return text || undefined;
}

function rowExercises(row: ParsedRow, workout: ParsedWorkout, resolve: Resolve, group: string | undefined): BuiltExercise[] {
  const circuit = workout.circuit;
  const isInterval = circuit?.kind === 'interval' || circuit?.kind === 'warmup';
  const isAmrap = circuit?.kind === 'amrap';
  const lastIndex = row.name.parts.length - 1;

  return row.name.parts.map((part, index) => {
    const [main, ...others] = part.options;
    const exercise: BuiltExercise = { exerciseId: resolve(main), sets: 1 };
    const label = cleanLabel(main.he);
    if (label) exercise.label = label;
    const alternatives = others.map((other) => ({ exerciseId: resolve(other), label: alternativeLabel(other, main) }));
    if (alternatives.length) exercise.alternatives = alternatives.map((a) => (a.label ? a : { exerciseId: a.exerciseId }));

    // Sets / rounds.
    if (isInterval) exercise.sets = circuit?.rounds ?? row.sets?.max ?? 1;
    else if (isAmrap) exercise.sets = circuit?.blocks ?? row.sets?.max ?? 1;
    else if (row.sets) {
      exercise.sets = row.sets.max;
      if (row.sets.min < row.sets.max) exercise.setsMin = row.sets.min;
    }

    // Target.
    const target = row.target;
    if (isInterval) {
      exercise.interval = true;
      exercise.durationSec = circuit?.workSec ?? (target?.kind === 'time' ? target.minSec : 60);
    } else if (target?.kind === 'time') {
      exercise.durationSec = target.minSec;
      if (target.maxSec > target.minSec) exercise.durationMaxSec = target.maxSec;
    } else if (target?.kind === 'reps') {
      exercise.reps = target.min;
      if (target.max > target.min) exercise.repsMax = target.max;
      if (target.unit !== 'reps') exercise.repsUnit = target.unit;
    } else {
      exercise.reps = 10;
    }
    if (target?.perSide) exercise.perSide = target.perSide;

    // Rest: inside a superset / circuit it comes after its last exercise.
    const isLast = index === lastIndex;
    if (isInterval) exercise.restSec = circuit?.restSec ?? row.rest?.minSec ?? 0;
    else if (isAmrap) exercise.restSec = 0;
    else if (row.rest) {
      exercise.restSec = isLast ? row.rest.minSec : 0;
      if (isLast && row.rest.maxSec > row.rest.minSec) exercise.restMaxSec = row.rest.maxSec;
    }

    if (group) exercise.supersetGroup = group;
    // Her tip, exactly as written (on the last exercise of a pair row — the row has one tip).
    if (isLast && row.notes) exercise.notes = row.notes;
    const targetNote = joinNotes(target?.extra, row.sets?.extra, row.rest?.extra);
    if (targetNote) exercise.targetNote = targetNote;
    return exercise;
  });
}

export function buildTemplate(workout: ParsedWorkout, resolve: Resolve): BuiltTemplate {
  const { title, kicker } = splitTitle(workout);
  const circuit = workout.circuit;
  let letter = 0;
  const exercises: BuiltExercise[] = [];
  const circuitGroup = circuit ? SUPERSET_LETTERS[letter++] : undefined;
  for (const row of workout.rows) {
    const group = circuitGroup ?? (row.name.parts.length > 1 ? SUPERSET_LETTERS[letter++] : undefined);
    exercises.push(...rowExercises(row, workout, resolve, group));
  }
  // AMRAP: rest between blocks after the last station.
  if (circuit?.kind === 'amrap' && exercises.length) exercises[exercises.length - 1].restSec = circuit.restBetweenBlocksSec ?? 60;

  // Her section title / focus cell, as written.
  const section = workout.sectionTitle;
  return {
    bankKey: `sheet:${workout.key}`,
    name: title,
    description: workout.focusText ?? section,
    kicker,
    workout: {
      title,
      order: 0,
      // The AMRAP rule is the only thing the player can't show: her section title says it.
      ...(circuit?.kind === 'amrap' && section ? { notes: section } : {}),
      exercises,
    },
    bank: {
      ...(kicker ? { kicker } : {}),
      location: workout.location,
      ...(workout.homeEquipment ? { homeEquipment: workout.homeEquipment } : {}),
      subcategory: workout.subcategory ?? 'full_body',
      focus: workout.focus,
      level: workout.level,
      equipment: workout.equipment,
      durationMin: estimateMinutes(workout),
      ...(circuit ? { circuit } : {}),
      source: workout.source,
    },
  };
}
