import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { sharedCopy, useCopy, useEndCoaching } from '@sistem/shared';
import { coachTraineesPath } from '../../../app/config/routes';
import { removeArchivedTrainee } from '../../../services/coach/coachService';

/** "מחיקה מהארכיון": confirm → the call (the server checks it is HER ended trainee) → back to the archive. */
export function useRemoveArchivedTrainee(traineeId: string) {
  const navigate = useNavigate();
  const copy = useCopy(sharedCopy).coach.archive.remove;
  const remove = useCallback(() => removeArchivedTrainee(traineeId), [traineeId]);
  const onRemoved = useCallback(() => navigate(coachTraineesPath('archive'), { replace: true }), [navigate]);
  // Same confirm → run → done flow as ending a coaching.
  return useEndCoaching(remove, onRemoved, copy.error);
}
