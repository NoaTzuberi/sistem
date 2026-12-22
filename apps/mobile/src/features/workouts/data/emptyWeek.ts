import type { ActivityOccurrence, CoachingStatus, Weekday } from '@sistem/types';
import { activityColor, addDaysToDate } from '@sistem/shared';
import type { ActivityColor } from '@sistem/shared';

// The plan tab without a plan this week (Dec 23): which line the hero says, and the 7-day strip under it.

/** Who she's waiting for: a live coach (building it), her first plan on its way, or nobody (self-guided). */
export type EmptyWeekState = 'coach' | 'waiting' | 'self';

export function emptyWeekState(coachingStatus: CoachingStatus | null | undefined): EmptyWeekState {
  if (coachingStatus === 'active') return 'coach';
  if (coachingStatus === 'waiting') return 'waiting';
  return 'self';
}

export interface StripDay {
  date: string;
  weekday: Weekday;
  isToday: boolean;
  /** The day she was active: a finished workout = pink (strength), else her first done workout's type color. */
  color: ActivityColor | null;
}

/** Sunday → Saturday of the week, each day filled when she finished something on it. */
export function weekStrip(
  weekStartDate: string,
  today: string,
  occurrences: readonly ActivityOccurrence[],
  workoutDays: readonly string[],
): StripDay[] {
  if (!weekStartDate) return []; // The week hasn't loaded yet.
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDaysToDate(weekStartDate, index);
    const done = occurrences.find((occurrence) => occurrence.date === date && occurrence.done);
    const color: ActivityColor | null = workoutDays.includes(date) ? 'pink' : done ? activityColor(done.type) : null;
    return { date, weekday: index as Weekday, isToday: date === today, color };
  });
}

/** "Dana Cohen" → "Dana". */
export function firstName(name: string | null | undefined): string | null {
  return name?.trim().split(/\s+/)[0] || null;
}
