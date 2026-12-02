import type { AiNutritionFreeText, AiNutritionProfile, CalorieSuggestion, NutritionPreferences } from '@sistem/types';
import type { OnboardingAnswersFields } from '../../onboarding/onboardingResponse.model';
import { ageRange, sanitizeFreeText } from '../../ai/aiPrivacy';

// What the model may know about her for the nutrition draft (AI_MODE, PRD §14; rules in ai/aiPrivacy.ts):
// option ids, an age band, the weeks left of her weight goal and her food texts sanitized. Her body numbers stay
// inside the calculation (computed in code); never her name, contact details, ids, birth date, height / weight,
// sex, photos, logs or body history. Her restrictions go as ids: they are already enforced in code (the food list).

/** Every text she wrote in the nutrition step, sanitized (names, contacts, dates, URLs removed) and short. */
export function collectFreeText(preferences: NutritionPreferences | null, knownNames: readonly string[] = []): AiNutritionFreeText[] {
  if (!preferences) return [];
  const texts: AiNutritionFreeText[] = [];
  const add = (source: string, value: string | undefined) => {
    const text = sanitizeFreeText(value, { knownNames });
    if (text) texts.push({ source, text });
  };
  add(`diet_type:${preferences.dietType}`, preferences.dietTypeDetails);
  for (const item of preferences.dietStyles) add(`diet_style:${item.id}`, item.details);
  for (const item of preferences.religious) add(`religious:${item.id}`, item.details);
  for (const item of preferences.intolerances) add(`intolerance:${item.id}`, item.details);
  for (const item of preferences.allergies) add(`allergy:${item.id}`, item.details);
  add('foods_loved', preferences.foodsLoved);
  add('foods_disliked', preferences.foodsDisliked);
  return texts;
}

/** The weight goal's weeks are what is left of her timeframe. `knownNames`: hers and her coach's. */
export function buildNutritionProfile(
  answers: OnboardingAnswersFields,
  preferences: NutritionPreferences | null,
  suggestion: CalorieSuggestion,
  knownNames: readonly string[] = [],
): AiNutritionProfile {
  const inputs = suggestion.inputs;
  const frequency = answers.trainingFrequency;
  return {
    ...(inputs.ageYears !== null && inputs.ageYears !== undefined ? { ageRange: ageRange(inputs.ageYears) } : {}),
    goals: answers.goals ?? [],
    ...(frequency ? { trainingDays: { min: frequency.minDays, max: frequency.maxDays } } : {}),
    ...(inputs.targetWeightKg !== null
      ? { weightGoalWeeks: inputs.timelineWeeks !== null ? Math.round(inputs.timelineWeeks * 10) / 10 : null }
      : {}),
    nutritionAnswered: preferences !== null,
    dietType: preferences?.dietType,
    dietStyles: preferences?.dietStyles.map((item) => item.id) ?? [],
    religious: preferences?.religious.map((item) => item.id) ?? [],
    intolerances: preferences?.intolerances.map((item) => item.id) ?? [],
    allergies: preferences?.allergies.map((item) => item.id) ?? [],
    mealsPerDay: preferences?.mealsPerDay ?? null,
    freeText: collectFreeText(preferences, knownNames),
  };
}

/** A draft stored before AI_MODE kept her exact age, height, weight, sex and target weight: shown in today's shape. */
export function toCurrentNutritionProfile(
  stored: AiNutritionProfile & { ageYears?: number; weightGoal?: { weeks: number | null } },
): AiNutritionProfile {
  const { ageYears, weightGoal, heightCm: _height, weightKg: _weight, gender: _gender, ...rest } = stored as typeof stored & {
    heightCm?: number;
    weightKg?: number;
    gender?: string;
  };
  return {
    ...rest,
    ...(rest.ageRange === undefined && ageYears !== undefined ? { ageRange: ageRange(ageYears) } : {}),
    ...(rest.weightGoalWeeks === undefined && weightGoal ? { weightGoalWeeks: weightGoal.weeks } : {}),
  };
}
