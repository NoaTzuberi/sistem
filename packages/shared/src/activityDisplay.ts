import type { ActivityDetails, ActivityTypeId, Language } from '@sistem/types';
import { sharedCopy } from './copy';
import { fill } from './i18n/copy';

// Her own activities (Dec 22): the words both apps show for them. Her own text (name, "other", place, note) is shown
// as written — never translated.

/** The type's label: the questionnaire's words for its activities, the general list's for the rest. */
export function activityTypeLabel(type: ActivityTypeId, language: Language): string {
  const copy = sharedCopy[language];
  const extra = copy.activities.extraTypes as Record<string, string>;
  const questionnaire = copy.onboardingOptions.activities as Record<string, string>;
  return extra[type] ?? questionnaire[type] ?? type;
}

/** The name on the tile: her name, else her "other" words, else the type. */
export function activityName(activity: Pick<ActivityDetails, 'type' | 'customType' | 'title'>, language: Language): string {
  if (activity.title) return activity.title;
  if (activity.type === 'other' && activity.customType) return activity.customType;
  return activityTypeLabel(activity.type, language);
}

/** "18:00 · 50 דק׳" — the parts she set, else ''. */
export function activityTimeLine(activity: Pick<ActivityDetails, 'time' | 'durationMin'>, language: Language): string {
  const parts: string[] = [];
  if (activity.time) parts.push(activity.time);
  if (activity.durationMin) parts.push(fill(sharedCopy[language].activities.minutes, { count: activity.durationMin }));
  return parts.join(' · ');
}
