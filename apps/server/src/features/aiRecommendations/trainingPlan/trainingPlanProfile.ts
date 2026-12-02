import type { AiTraineeProfile } from '@sistem/types';
import type { OnboardingAnswersFields } from '../../onboarding/onboardingResponse.model';
import { ageInYears, ageRange, sanitizeFreeText } from '../../ai/aiPrivacy';

// What the model may know about a trainee for the training draft (AI_MODE, PRD §14; rules in ai/aiPrivacy.ts):
// her answers by option id, an age band, and her injuries / limitations text sanitized. Never her name,
// email, phone, ids, birth date, height / weight, photos, logs, body history or the coach's notes about her.

/** `knownNames`: her name and her coach's — removed from her text. */
export function buildTraineeProfile(answers: OnboardingAnswersFields, now: Date, knownNames: readonly string[] = []): AiTraineeProfile {
  const frequency = answers.trainingFrequency;
  const limitations = sanitizeFreeText(answers.recovery?.notes, { knownNames });
  return {
    ...(answers.birthDate ? { ageRange: ageRange(ageInYears(answers.birthDate, now)) } : {}),
    ...(answers.gender ? { gender: answers.gender } : {}),
    goals: answers.goals ?? [],
    ...(frequency ? { trainingDays: { min: frequency.minDays, max: frequency.maxDays, flexible: Boolean(frequency.flexibleSchedule) } } : {}),
    preferredActivities: answers.preferredActivities ?? [],
    muscleFocus: answers.exercisePreferences?.muscleFocus ?? [],
    equipment: answers.equipment ?? [],
    recoveryFlags: (answers.recovery?.flags ?? []).filter((flag) => flag !== 'nothing_to_add'),
    ...(answers.trainingExperience ? { experience: answers.trainingExperience } : {}),
    ...(limitations ? { limitations } : {}),
  };
}

/** A draft stored before AI_MODE kept her exact age and more: shown in today's shape (never the old fields). */
export function toCurrentTraineeProfile(stored: AiTraineeProfile & { ageYears?: number; notes?: { recovery?: string } }): AiTraineeProfile {
  const { ageYears, notes, heightCm: _height, weightKg: _weight, ...rest } = stored as typeof stored & { heightCm?: number; weightKg?: number };
  return {
    ...rest,
    ...(rest.ageRange === undefined && ageYears !== undefined ? { ageRange: ageRange(ageYears) } : {}),
    ...(rest.limitations === undefined && notes?.recovery ? { limitations: notes.recovery } : {}),
  };
}

/**
 * The search text for the training-knowledge passages (RAG). Built from option ids
 * only — her free text is not sent to the embeddings provider.
 */
export function buildKnowledgeQuery(profile: AiTraineeProfile): string {
  const words = (ids: string[]) => ids.map((id) => id.replace(/_/g, ' ')).join(', ');
  const parts = [
    profile.goals.length > 0 ? `Goals: ${words(profile.goals)}.` : '',
    profile.trainingDays ? `Training ${profile.trainingDays.min}-${profile.trainingDays.max} days a week.` : '',
    profile.experience ? `Experience: ${words([profile.experience])}.` : '',
    profile.muscleFocus.length > 0 ? `Muscle focus: ${words(profile.muscleFocus)}.` : '',
    profile.recoveryFlags.length > 0 ? `Recovery: ${words(profile.recoveryFlags)}.` : '',
    profile.preferredActivities.length > 0 ? `Enjoys: ${words(profile.preferredActivities)}.` : '',
  ];
  return parts.filter(Boolean).join(' ') || 'General fitness training plan.';
}
