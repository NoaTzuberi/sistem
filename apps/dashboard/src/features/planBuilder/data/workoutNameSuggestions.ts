import type { DraftWorkout } from '../types';

/** The owner's name ideas (copy `nameSuggestions`), one group per kind of workout. */
export interface NameSuggestionGroups {
  fullBody: readonly string[];
  upperLower: readonly string[];
  pushPullLegs: readonly string[];
  cardio: readonly string[];
  external: readonly string[];
}

type StrengthGroup = 'fullBody' | 'upperLower' | 'pushPullLegs';

/** A strength workout type's own group (config ids); ABC and an unset type have none. */
const GROUP_OF_TYPE: Readonly<Record<string, StrengthGroup>> = {
  full_body: 'fullBody',
  upper: 'upperLower',
  lower: 'upperLower',
  lower_glute: 'upperLower',
  push: 'pushPullLegs',
  pull: 'pushPullLegs',
  legs: 'pushPullLegs',
};

const STRENGTH_ORDER: StrengthGroup[] = ['fullBody', 'upperLower', 'pushPullLegs'];

/** At most this many chips under the field. */
export const MAX_NAME_SUGGESTIONS = 6;

/**
 * The chips under an empty workout name: cardio and external workouts get their own ideas; a strength
 * workout gets its type's group first (full body / upper-lower / push-pull-legs), then the other
 * strength ideas, up to six.
 */
export function workoutNameSuggestions(workout: Pick<DraftWorkout, 'kind' | 'workoutType'>, groups: NameSuggestionGroups): string[] {
  if (workout.kind === 'cardio') return [...groups.cardio].slice(0, MAX_NAME_SUGGESTIONS);
  if (workout.kind === 'external') return [...groups.external].slice(0, MAX_NAME_SUGGESTIONS);
  const own = workout.workoutType ? GROUP_OF_TYPE[workout.workoutType] : undefined;
  const order = own ? [own, ...STRENGTH_ORDER.filter((group) => group !== own)] : STRENGTH_ORDER;
  const names = order.flatMap((group) => groups[group]);
  return [...new Set(names)].slice(0, MAX_NAME_SUGGESTIONS);
}
