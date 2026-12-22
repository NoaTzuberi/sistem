import { useEffect, useState } from 'react';
import type { ActivityTypeId } from '@sistem/types';
import { extractErrorMessage } from '@sistem/api-client';
import { getActiveLanguage } from '@sistem/shared';
import { createActivity, updateActivity, updateActivityOccurrence } from '../../../services/activities/activitiesService';
import { activitiesCopy } from '../copy';
import { formFor, formProblem, toCreatePayload, toDetails, toSchedule } from '../data/activityForm';
import type { ActivityForm, ActivitySheetMode } from '../data/activityForm';

/** The add sheet's two steps (docs/design/trainee-activities.html): which workout → its details. */
export type ActivitySheetStep = 'type' | 'details';

/**
 * The add / edit sheet's state and its save. Adding starts on the picker; editing opens on the details ("החלפה" goes
 * back to the picker). A day of a weekly series asks "only this time" / "from now on" first, then saves.
 */
export function useActivityEditor(mode: ActivitySheetMode | null, today: string, onSaved: () => void) {
  const [form, setForm] = useState<ActivityForm>(() => formFor(mode ?? { kind: 'create' }, today));
  const [step, setStep] = useState<ActivitySheetStep>(mode?.kind === 'create' ? 'type' : 'details');
  const [showEndDate, setShowEndDate] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showProblems, setShowProblems] = useState(false);
  const [askScope, setAskScope] = useState(false);

  // A new sheet (or a different activity) starts from its own values.
  useEffect(() => {
    if (!mode) return;
    const next = formFor(mode, today);
    setForm(next);
    setStep(mode.kind === 'create' ? 'type' : 'details');
    setShowEndDate(Boolean(next.endDate));
    setError(null);
    setShowProblems(false);
    setAskScope(false);
  }, [mode, today]);

  const problem = mode ? formProblem(form, mode) : null;

  function update(patch: Partial<ActivityForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  /** A tile tapped on the picker: that type, then the details. */
  function chooseType(type: ActivityTypeId) {
    update({ type });
    setStep('details');
  }

  async function run(save: () => Promise<unknown>) {
    setIsSaving(true);
    setError(null);
    try {
      await save();
      setAskScope(false);
      onSaved();
    } catch (failure) {
      setError(extractErrorMessage(failure, activitiesCopy[getActiveLanguage()].saveError));
    } finally {
      setIsSaving(false);
    }
  }

  /** Save pressed: checks, then saves — or asks the scope first for a day of a series. */
  function submit() {
    if (!mode) return;
    if (problem) {
      setShowProblems(true);
      if (problem === 'type') setStep('type');
      return;
    }
    if (mode.kind === 'create') void run(() => createActivity(toCreatePayload(form)));
    else if (mode.kind === 'series') void run(() => updateActivity(mode.activity.id, { ...toDetails(form), schedule: toSchedule(form) }));
    else if (mode.occurrence.recurring) setAskScope(true);
    else void run(() => updateActivity(mode.occurrence.activityId, toDetails(form)));
  }

  function saveWithScope(scope: 'once' | 'following') {
    if (mode?.kind !== 'occurrence') return;
    void run(() => updateActivityOccurrence(mode.occurrence.activityId, mode.occurrence.date, { scope, changes: toDetails(form) }));
  }

  return {
    form,
    update,
    step,
    chooseType,
    backToTypes: () => setStep('type'),
    showEndDate: showEndDate || Boolean(form.endDate),
    openEndDate: () => setShowEndDate(true),
    submit,
    isSaving,
    error,
    problem: showProblems ? problem : null,
    askScope,
    cancelScope: () => setAskScope(false),
    saveWithScope,
  };
}
