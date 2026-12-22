import type { ActivityWeekResponse, CoachingStatus } from '@sistem/types';
import { fill, useCopy } from '@sistem/shared';
import { workoutCopy } from '../copy';
import { emptyWeekState, firstName, weekStrip } from '../data/emptyWeek';

/**
 * The empty week's hero (no plan this week): the line for her state — her coach building it, her first plan on its
 * way, or planning it herself — and the week's strip (her active days so far).
 */
export function useEmptyWeek(
  weekStartDate: string,
  coachingStatus: CoachingStatus | null | undefined,
  coachName: string | null | undefined,
  activityWeek: ActivityWeekResponse | undefined,
) {
  const copy = useCopy(workoutCopy).emptyWeek;
  const state = emptyWeekState(coachingStatus);
  const name = firstName(coachName);
  const line =
    state === 'coach' ? (name ? fill(copy.coachLine, { name }) : copy.coachLineNoName) : state === 'waiting' ? copy.waitingLine : copy.selfLine;
  const today = activityWeek?.today ?? null;
  const days = weekStrip(weekStartDate, today ?? '', activityWeek?.occurrences ?? [], activityWeek?.workoutDays ?? []);
  return { state, line, days, activeDays: activityWeek?.activeDays ?? 0 };
}
