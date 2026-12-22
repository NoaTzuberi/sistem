import { useCallback, useState } from 'react';
import type { TraineeActivity } from '@sistem/types';
import { extractErrorMessage } from '@sistem/api-client';
import { getActiveLanguage, useLoad } from '@sistem/shared';
import { listActivitySeries, pauseActivitySeries, resumeActivitySeries, stopActivitySeries } from '../../../services/activities/activitiesService';
import { activitiesCopy } from '../copy';

/** "My regular activities": every series of hers, with pause / resume / stop in one place. */
export function useMySeries() {
  const load = useCallback(() => listActivitySeries(), []);
  const { data, error, isLoading, reload } = useLoad(load, activitiesCopy[getActiveLanguage()].loadError);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(id: string, action: (id: string) => Promise<TraineeActivity>): Promise<boolean> {
    setBusyId(id);
    setActionError(null);
    try {
      await action(id);
      reload();
      return true;
    } catch (failure) {
      setActionError(extractErrorMessage(failure, activitiesCopy[getActiveLanguage()].actionError));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  return {
    series: data ?? [],
    isLoading: isLoading && !data,
    error,
    reload,
    busyId,
    actionError,
    pause: (id: string) => run(id, pauseActivitySeries),
    resume: (id: string) => run(id, resumeActivitySeries),
    stop: (id: string) => run(id, stopActivitySeries),
  };
}
