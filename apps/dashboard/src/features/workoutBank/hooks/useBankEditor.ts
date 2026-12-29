import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlanRequestError } from '@sistem/api-client';
import { getActiveLanguage } from '@sistem/shared';
import type { BankHomeEquipment, BankLevel, BankLocation, BankSubcategory, PlanIssue } from '@sistem/types';
import { bankEditPath } from '../../../app/config/routes';
import { draftWorkoutFrom, newWorkout, workoutToInput } from '../../planBuilder/planDraft';
import type { DraftWorkout } from '../../planBuilder/types';
import { getBankTemplate, saveToBank, updateBankTemplate } from '../../../services/workoutBank/workoutBankService';
import { workoutBankCopy } from '../copy';

export interface BankFieldsDraft {
  location: BankLocation;
  homeEquipment: BankHomeEquipment;
  subcategory: BankSubcategory;
  level: BankLevel;
}

const NEW_FIELDS: BankFieldsDraft = { location: 'gym', homeEquipment: 'none', subcategory: 'full_body', level: 'any' };

/** Her own bank workout (new or `id`): the workout as a builder draft + its bank fields; saved explicitly. */
export function useBankEditor(id: string | undefined) {
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<DraftWorkout | null>(id ? null : newWorkout(''));
  const [fields, setFields] = useState<BankFieldsDraft>(NEW_FIELDS);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [issues, setIssues] = useState<PlanIssue[]>([]);

  useEffect(() => {
    if (!id) return;
    let isCurrent = true;
    getBankTemplate(id)
      .then((template) => {
        if (!isCurrent) return;
        setWorkout({ ...draftWorkoutFrom(template.workout), id: undefined, title: template.title });
        setFields({ location: template.location, homeEquipment: template.homeEquipment ?? 'none', subcategory: template.subcategory, level: template.level });
      })
      .catch(() => isCurrent && setError(workoutBankCopy[getActiveLanguage()].editor.loadError));
    return () => {
      isCurrent = false;
    };
  }, [id]);

  const changeWorkout = useCallback((next: DraftWorkout) => {
    setWorkout(next);
    setIsDirty(true);
  }, []);

  function changeFields(patch: Partial<BankFieldsDraft>) {
    setFields((current) => ({ ...current, ...patch }));
    setIsDirty(true);
  }

  async function save(): Promise<boolean> {
    if (!workout) return false;
    const copy = workoutBankCopy[getActiveLanguage()].editor;
    if (workout.exercises.length === 0) {
      setError(copy.needsExercise);
      return false;
    }
    setIsSaving(true);
    setError(undefined);
    setIssues([]);
    const payload = {
      workout: workoutToInput(workout, 0),
      title: workout.title.trim() || undefined,
      location: fields.location,
      homeEquipment: fields.location === 'home' ? fields.homeEquipment : null,
      subcategory: fields.subcategory,
      level: fields.level,
    };
    try {
      if (id) await updateBankTemplate(id, payload);
      else {
        const created = await saveToBank(payload);
        navigate(bankEditPath(created.id), { replace: true });
      }
      setIsDirty(false);
      return true;
    } catch (failure) {
      if (failure instanceof PlanRequestError && failure.issues.length > 0) setIssues(failure.issues);
      setError(failure instanceof PlanRequestError ? failure.message : copy.saveError);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  return { workout, fields, changeWorkout, changeFields, isDirty, isSaving, error, issues, save };
}
