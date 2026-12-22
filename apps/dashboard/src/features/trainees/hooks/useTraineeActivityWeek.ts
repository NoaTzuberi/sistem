import { useCallback } from 'react';
import { useLoad } from '@sistem/shared';
import { getTraineeActivityWeek } from '../../../services/activities/activitiesService';

/** Her own activities in one plan week (read-only, Dec 22). A failure shows nothing extra on the calendar. */
export function useTraineeActivityWeek(traineeId: string, weekStartDate: string) {
  const load = useCallback(() => getTraineeActivityWeek(traineeId, weekStartDate), [traineeId, weekStartDate]);
  // No error line: the calendar simply shows the coach's plan.
  return useLoad(load, '');
}
