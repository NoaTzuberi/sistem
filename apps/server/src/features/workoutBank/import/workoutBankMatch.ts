import { stripSourcePrefixes } from '../../exerciseFamilies/exerciseFamilyGrouping';

/**
 * Matches the English names in the coach's sheets to the exercise library (pure). Scoring = token
 * overlap after normalizing spellings (plurals, "DB", "RDL", hyphens), on the name, its aliases and the
 * original dataset title. Primary variants win ties. Thresholds keep doubtful pairs for the coach.
 */

export interface LibraryExercise {
  id: string;
  name: string;
  aliases: string[];
  originalTitle?: string | null;
  equipment: string[];
  isPrimaryVariant?: boolean;
  familyId?: string | null;
}

export type MatchStatus = 'matched' | 'unsure' | 'create';

export interface MatchCandidate {
  id: string;
  name: string;
  score: number;
}

export interface MatchResult {
  query: string;
  status: MatchStatus;
  best?: MatchCandidate;
  candidates: MatchCandidate[];
}

export const MATCH_THRESHOLD = 0.9;
export const UNSURE_THRESHOLD = 0.6;

const PHRASES: [RegExp, string][] = [
  [/\brdl\b/g, 'romanian deadlift'],
  [/\bdb\b/g, 'dumbbell'],
  [/\bohp\b/g, 'overhead press'],
  [/\bsmith machine\b/g, 'smith'],
  [/\bpush[\s-]?ups?\b/g, 'pushup'],
  [/\bpull[\s-]?ups?\b/g, 'pullup'],
  [/\bsit[\s-]?ups?\b/g, 'situp'],
  [/\bstep[\s-]?ups?\b/g, 'stepup'],
  [/\bpull[\s-]?downs?\b/g, 'pulldown'],
  [/\bpush[\s-]?downs?\b/g, 'pushdown'],
  [/\bkick[\s-]?backs?\b/g, 'kickback'],
  [/\bdumbbells\b/g, 'dumbbell'],
  [/\bbicep\b/g, 'biceps'],
  [/\btricep\b/g, 'triceps'],
  [/\bab\b/g, 'abs'],
  [/\bbanded\b/g, 'band'],
  [/\bresistance band\b/g, 'band'],
  [/\bez[\s-]?bar\b/g, 'ezbar'],
];

// The library's equipment field, as name words: "Romanian Deadlift" (barbell) also answers "Barbell RDL".
const EQUIPMENT_NAME_WORDS: Record<string, string> = {
  barbell: 'barbell',
  dumbbell: 'dumbbell',
  cable: 'cable',
  machine: 'machine',
  kettlebell: 'kettlebell',
  resistance_band: 'band',
  ez_curl_bar: 'ezbar',
};

const STOP_WORDS = new Set(['the', 'a', 'an', 'with', 'and', 'or', 'on', 'of', 'to', 'for', 'in']);

function singular(word: string): string {
  if (word.length <= 3 || word.endsWith('ss') || word === 'biceps' || word === 'triceps' || word === 'abs') return word;
  if (/(ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

export function normalizeName(name: string): string {
  let text = name.toLowerCase().replace(/[’'`]/g, '').replace(/&/g, ' and ').replace(/°/g, ' ');
  for (const [re, to] of PHRASES) text = text.replace(re, to);
  return text
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w))
    .map(singular)
    .join(' ');
}

function tokens(name: string): Set<string> {
  return new Set(normalizeName(name).split(' ').filter(Boolean));
}

/** Dice overlap of the two token sets; 1 = same words. `implied` = words the candidate's equipment adds. */
export function nameScore(a: string, b: string, implied: string[] = []): number {
  const ta = tokens(a);
  const tb = tokens(b);
  // An implied word counts only when the query names it (it never dilutes the score).
  for (const word of implied) if (ta.has(word)) tb.add(word);
  if (ta.size === 0 || tb.size === 0) return 0;
  if ([...ta].sort().join(' ') === [...tb].sort().join(' ')) return 1;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return (2 * shared) / (ta.size + tb.size);
}

export interface PreparedLibrary {
  items: { exercise: LibraryExercise; texts: string[]; implied: string[] }[];
}

export function prepareLibrary(library: LibraryExercise[]): PreparedLibrary {
  return {
    items: library.map((exercise) => ({
      exercise,
      // Source program prefixes ("UP …", "HM …", "Holman …") are not part of the movement.
      texts: [exercise.name, ...exercise.aliases, ...(exercise.originalTitle ? [exercise.originalTitle] : [])].map(stripSourcePrefixes),
      implied: exercise.equipment.map((id) => EQUIPMENT_NAME_WORDS[id]).filter((w): w is string => Boolean(w)),
    })),
  };
}

export function matchName(query: string, library: PreparedLibrary): MatchResult {
  const scored: MatchCandidate[] = [];
  for (const { exercise, texts, implied } of library.items) {
    let score = 0;
    for (const text of texts) score = Math.max(score, nameScore(query, text, implied));
    // A primary variant beats its copies on a tie.
    if (score > 0) scored.push({ id: exercise.id, name: exercise.name, score: score + (exercise.isPrimaryVariant ? 0.001 : 0) });
  }
  scored.sort((x, y) => y.score - x.score);
  const candidates = scored.slice(0, 3).map((c) => ({ ...c, score: Math.round(Math.min(1, c.score) * 100) / 100 }));
  const best = candidates[0];
  // Same top mark for two exercises of DIFFERENT families = ambiguous; library copies of one movement are not
  // (the primary variant is already first).
  const familyOf = (id: string) => library.items.find((item) => item.exercise.id === id)?.exercise.familyId ?? id;
  const tie =
    best && candidates[1] && candidates[1].score === best.score && best.score < 1 && familyOf(candidates[1].id) !== familyOf(best.id);
  const status: MatchStatus =
    best && best.score >= MATCH_THRESHOLD && !tie ? 'matched' : best && best.score >= UNSURE_THRESHOLD ? 'unsure' : 'create';
  return { query, status, best, candidates };
}
