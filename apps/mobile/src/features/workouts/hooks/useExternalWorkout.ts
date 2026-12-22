import { useState } from 'react';
import { extractErrorMessage } from '@sistem/api-client';
import { getActiveLanguage } from '@sistem/shared';
import { markExternalDone, undoExternalDone } from '../../../services/workoutLogs/workoutLogsService';
import { workoutCopy } from '../copy';

/**
 * An external workout's one button (Dec 22): "mark as done" → a completed log on the server; "undo" sets
 * it aside again (this week only). `onChanged` reloads the plan, so the status comes from the server.
 */
export function useExternalWorkout(onChanged: () => void) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(call: () => Promise<unknown>) {
    setIsSaving(true);
    setError(null);
    try {
      await call();
      onChanged();
    } catch (failure) {
      // Read when the answer arrives (the language may have changed meanwhile).
      setError(extractErrorMessage(failure, workoutCopy[getActiveLanguage()].external.error));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    isSaving,
    error,
    markDone: (planId: string, workoutId: string) => run(() => markExternalDone(planId, workoutId)),
    undo: (logId: string) => run(() => undoExternalDone(logId)),
  };
}
