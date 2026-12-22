import type { Language, OnboardingAnswers } from '@sistem/types';
import { sharedCopy } from './copy';
import { labelList } from './format';
import { fill } from './i18n/copy';

/** What a highlight is about — it picks the row's small icon. */
export type TraineeHighlightKind = 'injury' | 'recovery' | 'goal';

export interface TraineeHighlight {
  id: 'limitations' | 'flags' | 'goals' | 'experience' | 'improve' | 'favorite';
  kind: TraineeHighlightKind;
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
  if (limitations) highlights.push({ id: 'limitations', kind: 'injury', label: copy.coach.highlights.injuries, value: limitations, important: true });

  const flags = (answers.recovery?.flags ?? []).filter((flag) => flag !== 'nothing_to_add');
  if (flags.length > 0) {
    highlights.push({ id: 'flags', kind: 'recovery', label: labels.recovery, value: labelList(flags, options.recoveryFlags, language), important: true });
  }

  if (answers.goals?.length) highlights.push({ id: 'goals', kind: 'goal', label: labels.goals, value: labelList(answers.goals, options.goals, language) });

  if (answers.trainingExperience) {
    highlights.push({ id: 'experience', kind: 'goal', label: labels.trainingExperience, value: options.trainingExperience[answers.trainingExperience] });
  }

  const improve = text(answers.exercisePreferences?.improvementExerciseNotes);
  if (improve) highlights.push({ id: 'improve', kind: 'goal', label: labels.wantsToImprove, value: improve });

  const favorite = text(answers.exercisePreferences?.favoriteExerciseNotes);
  if (favorite) highlights.push({ id: 'favorite', kind: 'goal', label: labels.favoriteExercises, value: favorite });

  return highlights;
}

/** The collapsed banner's one line: "דגשים: כאב בברך · ירידה במשקל" (each value's first line; CSS cuts the rest). */
export function highlightsSummary(highlights: TraineeHighlight[], language: Language): string {
  const items = highlights.map((item) => item.value.split('\n')[0].trim()).join(' · ');
  return fill(sharedCopy[language].coach.highlights.summary, { items });
}

/** "Dana" of "Dana Levi" — the banner's title says the trainee's first name. */
export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}
