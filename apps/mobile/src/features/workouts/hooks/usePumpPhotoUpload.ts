import { useState } from 'react';
import type { ChangeEvent } from 'react';
import type { WorkoutLog } from '@sistem/types';
import { getActiveLanguage } from '@sistem/shared';
import { uploadPumpPhoto } from '../../../services/workoutLogs/workoutLogsService';
import { compressPhoto } from '../../privatePhotos/data/photoCompression';
import { uploadErrorMessage } from '../data/pumpPhotoErrors';
import { workoutCopy } from '../copy';

/**
 * The log page's "add a photo": the picked image is compressed on the phone (EXIF / GPS dropped) and uploaded as her
 * private Daily Pump photo — the same flow as the summary's PumpPhotoField.
 */
export function usePumpPhotoUpload(log: WorkoutLog, onLogChange: (log: WorkoutLog) => void) {
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still fires a change.
    event.target.value = '';
    if (!file) return;
    const copy = workoutCopy[getActiveLanguage()];
    setError(null);
    setPercent(0);
    try {
      const photo = await compressPhoto(file);
      onLogChange(await uploadPumpPhoto(log.id, photo, (fraction) => setPercent(Math.round(fraction * 100))));
    } catch (caught) {
      setError(uploadErrorMessage(caught, copy));
    } finally {
      setPercent(null);
    }
  }

  return { onPick, percent, isBusy: percent !== null, error };
}
