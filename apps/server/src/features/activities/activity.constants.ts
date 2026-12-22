import type { ActivityTypeId } from '@sistem/types';
import { ACTIVITY_IDS } from '../users/users.constants';

// Her own activities (owner, 2026-12-22). The types = the questionnaire's activities (its "other" becomes ours) + the
// general list's extra ones. Mirrored in the mobile features/activities/data/activityTypes.ts.

const QUESTIONNAIRE_TYPE_IDS = ACTIVITY_IDS.filter((id) => id !== 'other_activity');

export const ACTIVITY_TYPE_IDS = [
  ...QUESTIONNAIRE_TYPE_IDS,
  'walking',
  'spinning',
  'tennis_padel',
  'studio',
  'other',
] as const satisfies readonly ActivityTypeId[];

/**
 * Types she can no longer pick for a NEW activity (owner, 2026-12-22): runs have their own flows (free run, her own
 * runs). Activities already saved with one keep working — edited, marked done and shown as before.
 */
export const RETIRED_ACTIVITY_TYPE_IDS: readonly ActivityTypeId[] = ['running'];

/** Her questionnaire answer (preferredActivities) → the activity types she can pick from it. */
export function questionnaireTypes(preferredActivities: readonly string[] | undefined): ActivityTypeId[] {
  return (preferredActivities ?? []).filter((id): id is ActivityTypeId =>
    (QUESTIONNAIRE_TYPE_IDS as readonly string[]).includes(id),
  );
}

export const ACTIVITY_LIMITS = {
  customType: 40,
  title: 40,
  place: 60,
  note: 300,
  minDurationMin: 5,
  maxDurationMin: 600,
  /** A weekly series may start at most this far back (she adds what she already does) or ahead. */
  maxDaysBack: 31,
  maxDaysAhead: 366,
  /** Done marks: today and this many days back (like the meal tracker's window, a bit longer). */
  doneDaysBack: 14,
  /** Per trainee, so a runaway client can't fill the collection. */
  maxActivities: 200,
} as const;
