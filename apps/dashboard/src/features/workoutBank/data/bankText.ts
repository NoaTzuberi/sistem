import { bankLevelLabel, bankPlaceLabel, bankSubcategoryLabel, fill } from '@sistem/shared';
import type { BankCircuit, BankTemplateSummary, Language } from '@sistem/types';
import { workoutBankCopy } from '../copy';

// The bank's composed lines (from the workout's own fields; never invented wording).

/** A circuit's numbers: "24 דק׳ · 6 סבבים". */
export function circuitKicker(circuit: BankCircuit, language: Language): string | undefined {
  const rounds = circuit.rounds ?? circuit.blocks;
  if (!circuit.totalMin || !rounds) return undefined;
  return fill(workoutBankCopy[language].circuitKicker, { minutes: circuit.totalMin, rounds });
}

/** The line above a card's title: her kicker ("אופציה 1"), a circuit's numbers, else the type. */
export function cardKicker(item: Pick<BankTemplateSummary, 'kicker' | 'circuit' | 'subcategory'>, language: Language): string {
  return item.kicker ?? (item.circuit ? circuitKicker(item.circuit, language) : undefined) ?? bankSubcategoryLabel(item.subcategory, language);
}

/** The hero's line: "בית · בלי ציוד · כל רמה". */
export function placeAndLevel(item: Pick<BankTemplateSummary, 'location' | 'homeEquipment' | 'level'>, language: Language): string {
  return `${bankPlaceLabel(item.location, item.homeEquipment, language)} · ${bankLevelLabel(item.level, language)}`;
}

/** The title under the kicker: her name without its "אופציה 1: " start (the kicker line shows it). */
export function displayTitle(item: Pick<BankTemplateSummary, 'title' | 'kicker'>): string {
  const prefix = item.kicker ? `${item.kicker}:` : null;
  return prefix && item.title.startsWith(prefix) ? item.title.slice(prefix.length).trim() : item.title;
}

/** Row numbers: a superset (pair) shares one number — "3a", "3b" (the sheet's one row). */
export function exerciseNumbers(exercises: { supersetGroup?: string }[]): string[] {
  const numbers: string[] = [];
  let row = 0;
  let place = 0;
  exercises.forEach((exercise, index) => {
    const group = exercise.supersetGroup;
    const sameAsPrevious = Boolean(group) && index > 0 && exercises[index - 1].supersetGroup === group;
    const sameAsNext = Boolean(group) && exercises[index + 1]?.supersetGroup === group;
    if (sameAsPrevious) place += 1;
    else {
      row += 1;
      place = 0;
    }
    numbers.push(sameAsPrevious || sameAsNext ? `${row}${String.fromCharCode(97 + place)}` : String(row));
  });
  return numbers;
}
