import type { WorkoutLog } from '@sistem/types';
import { isFreeLog } from './freeWorkout';

// The workout log page (Dec 23) as plain functions: the sets ring and the status chips.

export interface LogProgress {
  done: number;
  total: number;
  /** 0–1 */
  ratio: number;
}

/** Sets done / planned (the server pre-fills every planned set; a done one is `completed`). */
export function logProgress(log: WorkoutLog): LogProgress {
  const total = log.sets.length;
  const done = log.sets.filter((set) => set.completed).length;
  return { done, total, ratio: total > 0 ? done / total : 0 };
}

export type LogChip = 'free' | 'partial' | 'done';

/** "חופשי" for a free workout, then "חלקי" (sets left) or "הושלם". */
export function logChips(log: WorkoutLog): LogChip[] {
  const chips: LogChip[] = [];
  if (isFreeLog(log)) chips.push('free');
  if (log.status === 'completed') chips.push(log.sets.some((set) => !set.completed) ? 'partial' : 'done');
  return chips;
}
