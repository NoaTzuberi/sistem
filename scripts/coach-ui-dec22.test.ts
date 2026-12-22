import { describe, expect, it } from 'vitest';
import type { OnboardingAnswers } from '@sistem/types';
import { buildTraineeHighlights, firstNameOf, highlightsSummary } from '../packages/shared/src/traineeHighlights';
import { MAX_NAME_SUGGESTIONS, workoutNameSuggestions } from '../apps/dashboard/src/features/planBuilder/data/workoutNameSuggestions';
import { planBuilderCopy } from '../apps/dashboard/src/features/planBuilder/copy';

// Dec 22 UI fixes: the "דגשים" banner's items / summary and the builder's workout name chips.

describe('workout name suggestions', () => {
  const groups = planBuilderCopy.he.nameSuggestions;

  it('puts the workout type’s own group first, then other strength ideas, up to six', () => {
    const push = workoutNameSuggestions({ workoutType: 'push' }, groups);
    expect(push.slice(0, 3)).toEqual(['דחיפה', 'משיכה', 'רגליים']);
    expect(push).toHaveLength(MAX_NAME_SUGGESTIONS);
    expect(workoutNameSuggestions({ workoutType: 'lower_glute' }, groups).slice(0, 2)).toEqual(['פלג גוף עליון', 'רגליים וישבן']);
    expect(workoutNameSuggestions({ workoutType: 'full_body' }, groups)[0]).toBe('גוף מלא');
  });

  it('starts with full body when the workout has no type (or ABC)', () => {
    expect(workoutNameSuggestions({}, groups)[0]).toBe('גוף מלא');
    expect(workoutNameSuggestions({ workoutType: 'abc_a' }, groups)[0]).toBe('גוף מלא');
  });

  it('gives cardio and external workouts their own ideas only', () => {
    expect(workoutNameSuggestions({ kind: 'cardio' }, groups)).toEqual(['ריצה קלה', 'אינטרוולים', 'הליכה מהירה']);
    expect(workoutNameSuggestions({ kind: 'external' }, groups)).toEqual(['פילאטיס', 'יוגה', 'סטודיו']);
  });
});

describe('trainee highlights', () => {
  const answers = {
    goals: ['lose_weight'],
    recovery: { flags: ['has_injury_or_limitation'], notes: 'Knee pain\nno jumping' },
  } as unknown as OnboardingAnswers;

  it('lists injuries first, each with its kind, and nothing for empty answers', () => {
    const items = buildTraineeHighlights(answers, 'he');
    expect(items.map((item) => item.kind)).toEqual(['injury', 'recovery', 'goal']);
    expect(items[0]).toMatchObject({ label: 'פציעות', value: 'Knee pain\nno jumping', important: true });
    expect(buildTraineeHighlights({} as OnboardingAnswers, 'he')).toEqual([]);
    expect(buildTraineeHighlights(null, 'he')).toEqual([]);
  });

  it('sums up the closed banner in one line (first line of each item)', () => {
    const summary = highlightsSummary(buildTraineeHighlights(answers, 'he'), 'he');
    expect(summary.startsWith('דגשים: Knee pain · ')).toBe(true);
    expect(summary).not.toContain('\n');
  });

  it('takes the first name for the title', () => {
    expect(firstNameOf('  Dana  Levi ')).toBe('Dana');
    expect(firstNameOf('נועה')).toBe('נועה');
  });
});
