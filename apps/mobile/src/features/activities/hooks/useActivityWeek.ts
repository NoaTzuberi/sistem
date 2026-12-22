import { useCallback, useEffect, useState } from 'react';
import type { ActivityOccurrence, ActivityWeekResponse } from '@sistem/types';
import { extractErrorMessage } from '@sistem/api-client';
import { getActiveLanguage, useLoad } from '@sistem/shared';
import { getActivityWeek, markActivityDone } from '../../../services/activities/activitiesService';
import { activitiesCopy } from '../copy';

/**
 * Her activities of one week (default: this week) and the days she was active. "Done" shows at once and is put back
 * when the server refuses.
 */
export function useActivityWeek(weekStart?: string) {
  const load = useCallback(() => getActivityWeek(weekStart), [weekStart]);
  const { data, error, isLoading, reload } = useLoad(load, activitiesCopy[getActiveLanguage()].loadError);
  const [week, setWeek] = useState<ActivityWeekResponse | undefined>(data);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => setWeek(data), [data]);

  const setDone = useCallback(
    async (occurrence: ActivityOccurrence, done: boolean) => {
      setActionError(null);
      const apply = (value: boolean) =>
        setWeek((current) =>
          current
            ? {
                ...current,
                occurrences: current.occurrences.map((item) =>
                  item.activityId === occurrence.activityId && item.date === occurrence.date
                    ? { ...item, done: value, doneAt: value ? new Date().toISOString() : null }
                    : item,
                ),
              }
            : current,
        );
      apply(done);
      try {
        await markActivityDone(occurrence.activityId, occurrence.date, done);
        // Active days come from the server (workouts count too).
        reload();
      } catch (failure) {
        apply(!done);
        setActionError(extractErrorMessage(failure, activitiesCopy[getActiveLanguage()].actionError));
      }
    },
    [reload],
  );

  return { week, error, isLoading: isLoading && !week, reload, setDone, actionError };
}
