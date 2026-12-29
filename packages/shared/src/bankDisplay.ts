import type { BankEquipment, BankFocus, BankHomeEquipment, BankLevel, BankLocation, BankSubcategory, Language, PlanExercise } from '@sistem/types';
import { sharedCopy } from './copy';
import { isolateLtr } from './i18n/bidi';

// The workout bank (Dec 29): ids → words, and one exercise's prescription as chips.

const copyOf = (language: Language) => sharedCopy[language].bank;

export function bankSubcategoryLabel(id: BankSubcategory | 'all', language: Language): string {
  return copyOf(language).subcategories[id];
}

export function bankLocationLabel(id: BankLocation | 'all', language: Language): string {
  return copyOf(language).locations[id];
}

export function bankHomeEquipmentLabel(id: BankHomeEquipment, language: Language): string {
  return copyOf(language).homeEquipment[id];
}

/** "חדר כושר" · "בית · בלי ציוד" · "בית · ציוד ביתי". */
export function bankPlaceLabel(location: BankLocation, homeEquipment: BankHomeEquipment | undefined, language: Language): string {
  return location === 'gym' ? copyOf(language).place.gym : copyOf(language).place[homeEquipment ?? 'none'];
}

export function bankLevelLabel(id: BankLevel, language: Language): string {
  return copyOf(language).levels[id];
}

export function bankFocusLabel(id: BankFocus, language: Language): string {
  return copyOf(language).focus[id];
}

export function bankEquipmentLabel(id: BankEquipment, language: Language): string {
  return copyOf(language).equipment[id];
}

/** "12–15", "60–90″" — a range reads low to high in Hebrew too; a unit mark stays on the number's right. */
export function rangeText(low: number | undefined, high: number | undefined, mark = ''): string {
  if (low === undefined) return '';
  return isolateLtr(`${high !== undefined && high > low ? `${low}–${high}` : String(low)}${mark}`);
}

type PrescriptionExercise = Pick<
  PlanExercise,
  'sets' | 'setsMin' | 'reps' | 'repsMax' | 'durationSec' | 'durationMaxSec' | 'restSec' | 'restMaxSec' | 'repsUnit' | 'perSide' | 'interval' | 'setTargets' | 'targetNote'
>;

export interface PrescriptionPart {
  /** The number(s), already LTR-isolated. */
  value: string;
  /** The words around it. `before` = "מנוחה" (it comes first). */
  before?: string;
  after?: string;
  /** Her own words from the sheet that go with it ("(או 30 שניות)"). */
  note?: string;
}

/**
 * One exercise as the prototype's single chip row: "4 סטים" · "12–15 לכל צד" · "מנוחה 60–90″".
 * A per-set exercise shows its set count only (its sets differ).
 */
export function describePrescription(exercise: PrescriptionExercise, language: Language): PrescriptionPart[] {
  const words = copyOf(language);
  const parts: PrescriptionPart[] = [{ value: rangeText(exercise.setsMin ?? exercise.sets, exercise.setsMin ? exercise.sets : undefined), after: exercise.interval ? words.rounds : words.sets }];
  if (!exercise.setTargets?.length) {
    const side = exercise.perSide ? words.perSide[exercise.perSide] : undefined;
    if (exercise.durationSec !== undefined && exercise.reps === undefined) {
      parts.push({ value: rangeText(exercise.durationSec, exercise.durationMaxSec), after: side ? `${words.seconds} ${side}` : words.seconds });
    } else if (exercise.reps !== undefined) {
      // A step / tap count keeps its word ("10 צעדים לכל כיוון").
      const unit = exercise.repsUnit ? words.repsUnits[exercise.repsUnit] : undefined;
      parts.push({ value: rangeText(exercise.reps, exercise.repsMax), after: [unit, side].filter(Boolean).join(' ') || words.repsUnits.reps });
    }
  }
  // Her leftover cell text, as written, right after the target.
  if (exercise.targetNote && parts.length > 1) parts[parts.length - 1].note = exercise.targetNote;
  if (exercise.restSec !== undefined && (exercise.restSec > 0 || (exercise.restMaxSec ?? 0) > 0)) {
    parts.push({ before: words.rest, value: rangeText(exercise.restSec, exercise.restMaxSec, words.secondsMark) });
  }
  return parts;
}
