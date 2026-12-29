import { rangeText, sharedCopy } from '@sistem/shared';
import type { Language } from '@sistem/types';
import type { planBuilderCopy } from '../copy';
import type { DraftExercise } from '../types';
import { exerciseSetCount } from './planStats';

export interface ExerciseValue {
  id: 'sets' | 'reps' | 'rest';
  /** The box's label on a phone (the desktop has the column headers). */
  label: string;
  /** Already LTR-isolated: "12–15", "60–90″". */
  text: string;
}

/** A closed row's three boxes: sets / reps (or seconds) / rest — ranges as "12–15", rest with ″. */
export function exerciseValues(exercise: DraftExercise, language: Language, copy: (typeof planBuilderCopy)['he']): ExerciseValue[] {
  const words = sharedCopy[language].bank;
  const sets = exerciseSetCount(exercise);
  const isPerSet = exercise.setTargets !== null;
  const side = exercise.perSide ? words.perSide[exercise.perSide] : undefined;
  let reps = '—';
  let repsLabel = copy.bank.columns.reps;
  if (!isPerSet && exercise.mode === 'time' && exercise.durationSec !== undefined) {
    reps = rangeText(exercise.durationSec, exercise.durationMaxSec, words.secondsMark);
    repsLabel = side ?? words.seconds;
  } else if (!isPerSet && exercise.reps !== undefined) {
    reps = rangeText(exercise.reps, exercise.repsMax);
    repsLabel = side ?? (exercise.repsUnit ? words.repsUnits[exercise.repsUnit] : copy.bank.columns.reps);
  }
  const rest = exercise.restSec !== undefined ? rangeText(exercise.restSec, exercise.restMaxSec, words.secondsMark) : '—';
  return [
    { id: 'sets', label: copy.bank.columns.sets, text: rangeText(exercise.setsMin && exercise.setsMin < sets ? exercise.setsMin : sets, exercise.setsMin ? sets : undefined) },
    { id: 'reps', label: repsLabel, text: reps },
    { id: 'rest', label: copy.bank.columns.rest, text: rest },
  ];
}
