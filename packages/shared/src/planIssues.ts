import type { Language, PlanIssue } from '@sistem/types';
import { sharedCopy } from './copy';
import { fill } from './i18n/copy';

/** A workout's letter by its place (A, B, C …) — the builder's tab letter; workouts are never numbered (Dec 22). */
export function workoutLetterOf(index: number): string {
  return index >= 0 && index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

/** 'Workout 2, exercise 1: …' — where the server says a refused plan is wrong (the message is already in her language). */
export function describeIssue(issue: PlanIssue, language: Language): string {
  const copy = sharedCopy[language].coach;
  const where = [
    ...(issue.blockWeek !== undefined ? [fill(copy.issueWeek, { n: issue.blockWeek })] : []),
    ...(issue.workoutIndex !== undefined ? [fill(copy.issueWorkout, { letter: workoutLetterOf(issue.workoutIndex) })] : []),
    ...(issue.exerciseIndex !== undefined ? [fill(copy.issueExercise, { n: issue.exerciseIndex + 1 })] : []),
  ].join(sharedCopy[language].common.listSeparator);
  return where ? fill(copy.issueAt, { where, message: issue.message }) : issue.message;
}
