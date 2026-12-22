import { useCallback } from 'react';
import { getActiveLanguage, useLoad } from '@sistem/shared';
import { getTraineeActivityWeek } from '../../../services/activities/activitiesService';
import { activitiesCopy } from '../copy';

/** Coach mode: a trainee's own activities this week (read-only, "added by the trainee"). */
export function useTraineeActivities(traineeId: string) {
  const load = useCallback(() => getTraineeActivityWeek(traineeId), [traineeId]);
  return useLoad(load, activitiesCopy[getActiveLanguage()].loadError);
}
