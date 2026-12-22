import type { ActivityTypeId } from '@sistem/types';

// Her own workouts (Dec 22, redesigned from docs/design/trainee-activities.html): the types the picker offers, in
// order. Labels: @sistem/shared activityTypeLabel; color + icon per type: @sistem/shared activityLook.ts.
//
// The picker offers every onboarding activity + the prototype's general list, without running (running has its own
// flows) and without duplicates (the questionnaire's "tennis" is offered as "tennis / padel"). Older activities saved
// as running / tennis still show with their own icon and color.

/** The prototype's general list, in its order ("עוד אימונים" starts with these). */
const GENERAL_TYPES: ActivityTypeId[] = [
  'pilates',
  'yoga',
  'swimming',
  'spinning',
  'functional_training',
  'dance',
  'tennis_padel',
  'walking',
  'cycling',
  'studio',
];

/** The rest of the onboarding list (features/onboarding/data/activities.ts order), after the general list. */
const MORE_QUESTIONNAIRE_TYPES: ActivityTypeId[] = [
  'gym_strength_training',
  'calisthenics',
  'crossfit',
  'rowing',
  'hiking',
  'jump_rope',
  'mobility',
  'boxing',
  'martial_arts',
  'brazilian_jiu_jitsu',
  'muay_thai',
  'surfing',
  'skateboarding',
  'climbing',
  'skiing',
  'snowboarding',
  'football_soccer',
  'basketball',
  'volleyball',
  'table_tennis',
  'badminton',
  'rugby',
];

/** Every type the picker offers ("other" last). */
export const PICKER_TYPES: ActivityTypeId[] = [...GENERAL_TYPES, ...MORE_QUESTIONNAIRE_TYPES, 'other'];

/** Questionnaire ids the picker shows under another id. */
const PICKER_ALIAS: Partial<Record<ActivityTypeId, ActivityTypeId>> = { tennis: 'tennis_padel' };

/** The picker's two groups: her questionnaire's activities ("★ מהשאלון שלך"), then everything else. */
export function typeChoices(fromQuestionnaire: readonly ActivityTypeId[]): { mine: ActivityTypeId[]; more: ActivityTypeId[] } {
  const mine = fromQuestionnaire
    .map((type) => PICKER_ALIAS[type] ?? type)
    .filter((type, index, list) => PICKER_TYPES.includes(type) && type !== 'other' && list.indexOf(type) === index);
  return { mine, more: PICKER_TYPES.filter((type) => !mine.includes(type)) };
}
