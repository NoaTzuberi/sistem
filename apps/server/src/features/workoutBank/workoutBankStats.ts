import type { BankEquipment } from '@sistem/types';

// Pure numbers of a bank workout: how many exercises / sets, about how long, which equipment.

interface StatExercise {
  sets: number;
  reps?: number;
  repsMax?: number;
  durationSec?: number;
  restSec?: number;
  perSide?: string;
  setTargets?: unknown[];
}

/** A rep ≈ 3 s (per side doubles), a timed set as written, rest as written (60 s when missing). */
export function estimateWorkoutMinutes(exercises: StatExercise[]): number {
  let seconds = 0;
  for (const exercise of exercises) {
    const sets = exercise.setTargets?.length ?? exercise.sets;
    const sides = exercise.perSide === 'leg' || exercise.perSide === 'side' || exercise.perSide === 'direction' ? 2 : 1;
    const reps = exercise.reps !== undefined ? ((exercise.reps + (exercise.repsMax ?? exercise.reps)) / 2) * 3 : undefined;
    const work = (exercise.durationSec ?? reps ?? 40) * sides;
    seconds += sets * (work + (exercise.restSec ?? 60));
  }
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

export function workoutSetCount(exercises: StatExercise[]): number {
  return exercises.reduce((sum, exercise) => sum + (exercise.setTargets?.length ?? exercise.sets), 0);
}

const LIBRARY_TO_BANK: Record<string, BankEquipment> = {
  barbell: 'barbell',
  ez_curl_bar: 'barbell',
  dumbbell: 'dumbbells',
  kettlebell: 'dumbbells',
  cable: 'cables',
  machine: 'machines',
  resistance_band: 'bands',
  bodyweight: 'none',
  no_equipment: 'none',
};

/** The bank equipment of a workout from its exercises' library equipment ("none" only when nothing else). */
export function bankEquipmentOf(libraryEquipment: string[][]): BankEquipment[] {
  const found = new Set<BankEquipment>();
  for (const list of libraryEquipment) for (const id of list) if (LIBRARY_TO_BANK[id]) found.add(LIBRARY_TO_BANK[id]);
  if (found.size > 1) found.delete('none');
  return found.size > 0 ? [...found] : ['none'];
}
