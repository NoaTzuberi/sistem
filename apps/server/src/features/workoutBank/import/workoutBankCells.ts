/**
 * Pure parsers for one cell of the coach's workout-bank sheets (Hebrew units). Each returns what it
 * understood plus `extra` (text it kept but could not place) — never guesses silently; the import report
 * lists every `extra` and every null.
 */

export interface Range {
  min: number;
  max: number;
}

export type SetsUnit = 'sets' | 'rounds' | 'blocks';
export interface ParsedSets extends Range {
  unit: SetsUnit;
  extra?: string;
}

export type RepsUnit = 'reps' | 'steps' | 'taps';
/** What "per side" means in her wording: לכל רגל / צד / כיוון / אות / תרגיל. */
export type PerSide = 'leg' | 'side' | 'direction' | 'letter' | 'exercise';

export type ParsedTarget =
  | { kind: 'reps'; min: number; max: number; unit: RepsUnit; perSide?: PerSide; extra?: string }
  | { kind: 'time'; minSec: number; maxSec: number; perSide?: PerSide; extra?: string };

export type RestWhen = 'after_superset' | 'between_blocks' | 'before_workout';
export interface ParsedRest {
  minSec: number;
  maxSec: number;
  when?: RestWhen;
  extra?: string;
}

const RANGE = /(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)/;
const SECONDS = /(?:שניות|שנ['׳]?|שנ'|sec)/;
const MINUTES = /(?:דקות|דק['׳]|דקה)/;

function readRange(text: string): (Range & { rest: string }) | null {
  const match = RANGE.exec(text);
  if (!match) return null;
  const min = Number(match[1] ?? match[3]);
  const max = Number(match[2] ?? match[3]);
  return { min: Math.min(min, max), max: Math.max(min, max), rest: text.slice(0, match.index) + text.slice(match.index + match[0].length) };
}

function readPerSide(text: string): { perSide?: PerSide; rest: string } {
  const match = /לכל\s+(רגל|צד|כיוון|אות|תרגיל)/.exec(text);
  if (!match) return { rest: text };
  const map: Record<string, PerSide> = { רגל: 'leg', צד: 'side', כיוון: 'direction', אות: 'letter', תרגיל: 'exercise' };
  return { perSide: map[match[1]], rest: text.replace(match[0], '') };
}

/** Leftover words of a cell, as written (only spaces trimmed). */
function tidy(text: string): string | undefined {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

/** "3" · "4 סטים" · "6 סבבים" · "4 בלוקים (מקס' סבבים ב-4 דק')" · "2-3" (a superset's sets, read from a d-m date cell). */
export function parseSets(cell: string | undefined): ParsedSets | null {
  if (!cell) return null;
  const unit: SetsUnit = /סבב/.test(cell) && !/בלוק/.test(cell) ? 'rounds' : /בלוק/.test(cell) ? 'blocks' : 'sets';
  const head = cell.replace(/\(.*\)/, '');
  const range = readRange(head);
  if (!range) return null;
  const extra = /\(.*\)/.exec(cell)?.[0];
  return { min: range.min, max: range.max, unit, extra: extra?.trim() };
}

/**
 * "12" · "12-15" · "10-12 לכל רגל" · "12-15 חזרות לכל רגל" · "10 צעדים לכל כיוון" · "30 שניות רצופות" ·
 * "45-60 שניות" · "40 שנ' (20 שנ' לכל רגל)" · "12-15 חזרות (או 30 שניות)" · "16-20 טפיחות (8-10 לכל צד)".
 * A bracketed alternative ("(או …)") is kept as `extra` for the coach's note — never a second target.
 */
export function parseTarget(cell: string | undefined): ParsedTarget | null {
  if (!cell) return null;
  const bracket = /\(([^)]*)\)/.exec(cell);
  const main = bracket ? cell.replace(bracket[0], ' ') : cell;
  const extraParts: string[] = [];
  // Her bracket stays as written, brackets included (shown next to the target).
  if (bracket) extraParts.push(bracket[0].trim());

  const side = readPerSide(main);
  const range = readRange(side.rest);
  if (!range) return null;
  let rest = range.rest;
  // A bracket ("(20 שנ' לכל רגל)") stays her words as written — never read into the target.
  const perSide = side.perSide;

  if (SECONDS.test(rest)) {
    rest = rest.replace(SECONDS, '');
    if (tidy(rest)) extraParts.unshift(tidy(rest)!);
    return { kind: 'time', minSec: range.min, maxSec: range.max, perSide, extra: tidy(extraParts.join(' · ')) };
  }
  if (MINUTES.test(rest)) {
    rest = rest.replace(MINUTES, '');
    if (tidy(rest)) extraParts.unshift(tidy(rest)!);
    return { kind: 'time', minSec: range.min * 60, maxSec: range.max * 60, perSide, extra: tidy(extraParts.join(' · ')) };
  }
  const unit: RepsUnit = /צעד/.test(rest) ? 'steps' : /טפיח/.test(rest) ? 'taps' : 'reps';
  rest = rest.replace(/חזרות|חזרה|צעדים|צעד|טפיחות/g, '');
  if (tidy(rest)) extraParts.unshift(tidy(rest)!);
  return { kind: 'reps', min: range.min, max: range.max, unit, perSide, extra: tidy(extraParts.join(' · ')) };
}

/** "90 שנ'" · "90-120 שנ'" · "ללא" / "ללא מנוחה" = 0 · "60 שנ' בסוף הסופר-סט" · "60 שנ' בין בלוקים" · "60 שנ' לפני האימון". */
export function parseRest(cell: string | undefined): ParsedRest | null {
  if (!cell) return null;
  if (/^ללא/.test(cell.trim())) return { minSec: 0, maxSec: 0, extra: tidy(cell.replace(/ללא( מנוחה)?/, '')) };
  const range = readRange(cell);
  if (!range) return null;
  let rest = range.rest;
  const factor = MINUTES.test(rest) && !SECONDS.test(rest) ? 60 : 1;
  rest = rest.replace(SECONDS, '').replace(MINUTES, '');
  let when: RestWhen | undefined;
  if (/בסוף הסופר-?סט/.test(rest)) {
    when = 'after_superset';
    rest = rest.replace(/בסוף הסופר-?סט/, '');
  } else if (/בין בלוקים/.test(rest)) {
    when = 'between_blocks';
    rest = rest.replace(/בין בלוקים/, '');
  } else if (/לפני האימון/.test(rest)) {
    when = 'before_workout';
    rest = rest.replace(/לפני האימון/, '');
  }
  return { minSec: range.min * factor, maxSec: range.max * factor, when, extra: tidy(rest) };
}

export interface NameOption {
  /** Her Hebrew wording for this option (may be the whole cell when the Hebrew is not split). */
  he?: string;
  /** The English name she gave in brackets, expanded ("Lying / Seated Leg Curl" → "Lying Leg Curl"). */
  en?: string;
}

export interface ParsedName {
  /** The cell as written — kept as her label. */
  label: string;
  /** Exercises done together in this row ("A + B": an arm superset, two moves in one row). */
  parts: { label: string; options: NameOption[] }[];
}

const EN_GROUP = /\(([^()]*[A-Za-z][^()]*)\)/g;

// A part ending in one of these is a modifier waiting for the movement ("Flat Barbell / Dumbbell Bench Press").
const MODIFIER_WORDS = new Set([
  'barbell', 'dumbbell', 'db', 'smith', 'cable', 'machine', 'band', 'banded', 'weighted', 'bottle', 'trx',
  'flat', 'incline', 'seated', 'lying', 'standing', 'walking', 'reverse', 'forward', 'lateral', 'underhand',
  'close-grip', 'wide-grip', 'single-arm', 'single-leg', 'fast', 'jump', 'hanging', 'heavy',
]);

/** "Lying / Seated Leg Curl" → ["Lying Leg Curl", "Seated Leg Curl"]: a modifier-only part borrows the last part's tail. */
export function expandEnglishOptions(text: string): string[] {
  const parts = text.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return parts;
  const last = parts[parts.length - 1].split(/\s+/);
  if (last.length < 2) return parts;
  // The movement = the last two words of a 3+ word name ("Captain's Chair Leg Raises" → "Leg Raises").
  const tail = (last.length >= 3 ? last.slice(-2) : last.slice(1)).join(' ');
  return parts.map((part, index) => {
    if (index === parts.length - 1) return part;
    const words = part.split(/\s+/);
    const lastWord = words[words.length - 1].toLowerCase();
    return words.length === 1 || MODIFIER_WORDS.has(lastWord) ? `${part} ${tail}` : part;
  });
}

function splitTopLevel(text: string, separator: RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0) {
      const match = separator.exec(text.slice(i));
      if (match && match.index === 0) {
        out.push(current);
        current = '';
        i += match[0].length - 1;
        continue;
      }
    }
    current += ch;
  }
  out.push(current);
  return out.map((s) => s.trim()).filter(Boolean);
}

// " או " right after an English bracket = a new alternative ("(Weighted Step-Up) או סקוואט בולגרי");
// an " או " inside the Hebrew before the bracket only describes the bracket's options.
function splitAlternatives(label: string): string[] {
  const out: string[] = [];
  let rest = label;
  for (;;) {
    const match = /\)\s+או\s+/.exec(rest);
    if (!match) break;
    out.push(rest.slice(0, match.index + 1));
    rest = rest.slice(match.index + match[0].length);
  }
  out.push(rest);
  return out.map((s) => s.trim()).filter(Boolean);
}

/**
 * Her Hebrew options, only when they are full names that can stand next to the English ones: "X / Y", or
 * "X או Y" where both start with the same word ("סקוואט קפיצה או סקוואט מהיר"). "…עם משקולות יד או מוט" is ONE
 * phrase (its order may differ from the English): it stays whole, on the main exercise.
 */
function pairableHebrew(hebrew: string): string[] {
  const bySlash = hebrew.split(/\s+\/\s+/);
  if (bySlash.length > 1) return bySlash;
  const byOr = hebrew.split(/\s+או\s+/);
  if (byOr.length < 2) return [hebrew];
  const first = (text: string) => text.trim().split(/\s+/)[0];
  return byOr.every((part) => first(part) === first(byOr[0])) ? byOr : [hebrew];
}

const BARE_ENGLISH = /^[A-Za-z0-9\s'’\-/&.]+$/;

function parseOne(label: string): NameOption[] {
  const options: NameOption[] = [];
  for (const chunk of splitAlternatives(label)) {
    if (BARE_ENGLISH.test(chunk)) {
      options.push(...expandEnglishOptions(chunk).map((en) => ({ en })));
      continue;
    }
    const english = [...chunk.matchAll(EN_GROUP)].map((m) => m[1]);
    const hebrew = chunk.replace(EN_GROUP, ' ').replace(/\s+/g, ' ').trim();
    if (english.length === 0) {
      options.push({ he: hebrew || chunk });
      continue;
    }
    const enOptions = english.flatMap(expandEnglishOptions);
    const heParts = pairableHebrew(hebrew);
    enOptions.forEach((en, index) => {
      // Hebrew and English split alike → pair them; otherwise the whole Hebrew text labels each.
      const he = heParts.length === enOptions.length ? heParts[index] : hebrew;
      options.push({ he: he || undefined, en });
    });
  }
  return options;
}

export function parseExerciseName(cell: string): ParsedName {
  const label = cell.replace(/\s+/g, ' ').trim();
  // "פינישר – סופר-סט …" is one exercise; only a " + " between two names is a pair.
  const parts = splitTopLevel(label, /^\s\+\s/).map((part) => ({ label: part, options: parseOne(part) }));
  return { label, parts };
}
