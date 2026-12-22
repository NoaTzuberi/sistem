import { useCallback } from 'react';
import { sharedCopy, useCopy, useEndCoaching } from '@sistem/shared';
import { endCoaching } from '../../../services/coach/coachService';
import { useCoachData } from '../../../services/coach/CoachDataContext';

/**
 * "סיום ליווי" from the trainee drawer: ask → confirm → the coach's lists load again (she moves to the
 * archive) and the drawer closes. The same server call as the ⋯ menu of her profile.
 */
export function useDrawerEndCoaching(traineeId: string | null, closeDrawer: () => void) {
  const shared = useCopy(sharedCopy);
  const { reload } = useCoachData();
  return useEndCoaching(
    useCallback(() => (traineeId ? endCoaching(traineeId) : Promise.resolve()), [traineeId]),
    useCallback(() => {
      reload();
      closeDrawer();
    }, [reload, closeDrawer]),
    shared.coach.endCoaching.error,
  );
}
