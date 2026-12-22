import type { ActivityOccurrence } from '@sistem/types';
import { weekdayOf } from '../../activities/data/activityForm';
import type { PlannedWorkout } from './weekPlanDisplay';

// The week row on Workouts (Dec 22, docs/design/trainee-activities.html screen 4): her coach's workouts and her own
// workouts together, each on its day — Sunday first, a day's plan workouts before her own, a plan workout without a
// day at the end (in plan order).

export type WeekRowItem = { kind: 'workout'; planned: PlannedWorkout } | { kind: 'activity'; occurrence: ActivityOccurrence };

const NO_DAY = 7;

/** One list, by day. Within a day: plan workouts in plan order, then her own by time (the server's order). */
export function weekRowItems(workouts: readonly PlannedWorkout[], occurrences: readonly ActivityOccurrence[]): WeekRowItem[] {
  const ranked = [
    ...workouts.map((planned, index) => ({ day: planned.workout.dayOfWeek ?? NO_DAY, group: 0, index, item: { kind: 'workout', planned } as const })),
    ...occurrences.map((occurrence, index) => ({ day: weekdayOf(occurrence.date), group: 1, index, item: { kind: 'activity', occurrence } as const })),
  ];
  ranked.sort((a, b) => a.day - b.day || a.group - b.group || a.index - b.index);
  return ranked.map(({ item }) => item);
}

export function weekRowKey(item: WeekRowItem): string {
  return item.kind === 'workout' ? `workout:${item.planned.workout.id}` : `activity:${item.occurrence.activityId}:${item.occurrence.date}`;
}
