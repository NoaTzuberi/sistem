import { useState } from 'react';
import type { ActivityOccurrence } from '@sistem/types';
import { extractErrorMessage } from '@sistem/api-client';
import { getActiveLanguage } from '@sistem/shared';
import { deleteActivity, deleteActivityOccurrence, stopActivitySeries } from '../../../services/activities/activitiesService';
import { activitiesCopy } from '../copy';

/** Which confirm sheet is open over the details. */
export type ActivityConfirm = 'deleteScope' | 'deleteOnce' | 'deleteSeries' | 'stop' | null;

/** The details sheet's delete / stop flows (each behind a confirm sheet). `onDone` reloads the week and closes. */
export function useActivityActions(occurrence: ActivityOccurrence | null, onDone: () => void) {
  const [confirm, setConfirm] = useState<ActivityConfirm>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setIsWorking(true);
    setError(null);
    try {
      await action();
      setConfirm(null);
      onDone();
    } catch (failure) {
      setError(extractErrorMessage(failure, activitiesCopy[getActiveLanguage()].actionError));
    } finally {
      setIsWorking(false);
    }
  }

  return {
    confirm,
    isWorking,
    error,
    /** Delete pressed: a series asks "only this time" / "the whole series", a one-off asks once. */
    askDelete: () => setConfirm(occurrence?.recurring ? 'deleteScope' : 'deleteOnce'),
    askStop: () => setConfirm('stop'),
    askDeleteSeries: () => setConfirm('deleteSeries'),
    cancel: () => {
      setConfirm(null);
      setError(null);
    },
    deleteThisDay: () => occurrence && run(() => deleteActivityOccurrence(occurrence.activityId, occurrence.date)),
    deleteWhole: () => occurrence && run(() => deleteActivity(occurrence.activityId)),
    stop: () => occurrence && run(() => stopActivitySeries(occurrence.activityId)),
  };
}
