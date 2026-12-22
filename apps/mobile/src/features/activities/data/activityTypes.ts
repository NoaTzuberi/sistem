import type { ActivityTypeId } from '@sistem/types';

// Her own activities (Dec 22): the general list the add sheet offers after her questionnaire's activities (the
// owner's order), and an icon per type. Labels: @sistem/shared activityTypeLabel.

export const GENERAL_TYPES: ActivityTypeId[] = [
  'pilates',
  'yoga',
  'swimming',
  'running',
  'walking',
  'spinning',
  'cycling',
  'dance',
  'crossfit',
  'tennis_padel',
  'studio',
];

/** The add sheet's chips: her questionnaire's first (marked), then the general list, then "other". */
export function typeChoices(fromQuestionnaire: readonly ActivityTypeId[]): { type: ActivityTypeId; fromQuestionnaire: boolean }[] {
  const mine = fromQuestionnaire.filter((type, index) => fromQuestionnaire.indexOf(type) === index && type !== 'other');
  return [
    ...mine.map((type) => ({ type, fromQuestionnaire: true })),
    ...GENERAL_TYPES.filter((type) => !mine.includes(type)).map((type) => ({ type, fromQuestionnaire: false })),
    { type: 'other' as const, fromQuestionnaire: false },
  ];
}

