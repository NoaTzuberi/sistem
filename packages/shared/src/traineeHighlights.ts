import type { Language, OnboardingAnswers } from '@sistem/types';
import { sharedCopy } from './copy';
import { labelList } from './format';

export interface TraineeHighlight {
  id: 'limitations' | 'flags' | 'goals' | 'experience' | 'improve' | 'favorite';
  label: string;
  value: string;
  /** Her injuries / limitations: shown first and marked, so the coach never misses them. */
  important?: boolean;
}

// "דגשים" (Dec 22): what the coach must keep in mind while building a plan, from the questionnaire —
// her injuries / limitations first, then goals, experience and what she said about exercises. Only
// answered items; free text exactly as she wrote it. Used by the dashboard builder and coach mode.
export function buildTraineeHighlights(answers: OnboardingAnswers | null | undefined, language: Language): TraineeHighlight[] {
  if (!answers) return [];
  const copy = sharedCopy[language];
  const labels = copy.onboardingSections;
  const options = copy.onboardingOptions;
  const highlights: TraineeHighlight[] = [];
  const text = (value: string | undefined) => value?.trim() ?? '';

  const limitations = text(answers.recovery?.notes);
  if (limitations) highlights.push({ id: 'limitations', label: labels.notes, value: limitations, important: true });

  const flags = (answers.recovery?.flags ?? []).filter((flag) => flag !== 'nothing_to_add');
  if (flags.length > 0) highlights.push({ id: 'flags', label: labels.recovery, value: labelList(flags, options.recoveryFlags, language), important: true });

  if (answers.goals?.length) highlights.push({ id: 'goals', label: labels.goals, value: labelList(answers.goals, options.goals, language) });

  if (answers.trainingExperience) {
    highlights.push({ id: 'experience', label: labels.trainingExperience, value: options.trainingExperience[answers.trainingExperience] });
  }

  const improve = text(answers.exercisePreferences?.improvementExerciseNotes);
  if (improve) highlights.push({ id: 'improve', label: labels.wantsToImprove, value: improve });

  const favorite = text(answers.exercisePreferences?.favoriteExerciseNotes);
  if (favorite) highlights.push({ id: 'favorite', label: labels.favoriteExercises, value: favorite });

  return highlights;
}
