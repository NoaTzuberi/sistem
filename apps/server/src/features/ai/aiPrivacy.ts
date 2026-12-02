// THE rules for what a trainee's data looks like when it leaves for the AI provider (PRD §14, AI_MODE).
// Both drafts (training, nutrition) send only option ids, an age range and her own words passed through
// sanitizeFreeText. Never her name, contact details, ids, birth date, photos, logs or body history.

/** Her own words sent per field (limitations, food notes): short, so a long story never leaves. */
export const AI_FREE_TEXT_MAX_LENGTH = 200;

const REMOVED = '[removed]';

const AGE_BANDS: readonly [number, number][] = [
  [18, 24],
  [25, 34],
  [35, 44],
  [45, 54],
  [55, 64],
];

/** Her age as a band ("25–34"), never the number. */
export function ageRange(age: number): string {
  if (age < 18) return 'under 18';
  const band = AGE_BANDS.find(([from, to]) => age >= from && age <= to);
  return band ? `${band[0]}–${band[1]}` : '65+';
}

export function ageInYears(birthDate: Date, now: Date): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < birthDate.getUTCMonth() ||
    (now.getUTCMonth() === birthDate.getUTCMonth() && now.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;
const EMAIL_PATTERN = /[^\s@,;:()<>]+@[^\s@,;:()<>]+\.[a-z]{2,}/gi;
// A run of digits with phone-like separators; removed only with 7+ digits, so "3x10" or "60-80 kg" stay.
const PHONE_CANDIDATE_PATTERN = /\+?\d[\d\s().-]{5,}\d/g;
const PHONE_MIN_DIGITS = 7;
// 12/03/2024, 12.3.24, 2024-03-12
const NUMERIC_DATE_PATTERN = /\b\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\b/g;
const EN_MONTHS = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const HE_MONTHS = '(?:ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)';
// A month name only counts as a date next to a number ("12 March", "March 2021", "במרץ 2021") — "מרץ" alone is also a word.
const WORDY_DATE_PATTERN = new RegExp(
  `\\d{1,2}\\s*(?:ב|ל)?${HE_MONTHS}(?:\\s*\\d{2,4})?|(?:ב|ל)?${HE_MONTHS}\\s*\\d{2,4}|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${EN_MONTHS}\\b(?:,?\\s*\\d{2,4})?|\\b${EN_MONTHS}\\s+\\d{1,4}(?:st|nd|rd|th)?\\b(?:,?\\s*\\d{4})?`,
  'giu',
);
// A year on its own ("surgery in 2019") can point to her: removed too.
const YEAR_PATTERN = /\b(?:19|20)\d{2}\b/g;
// "my name is Maya", "שמי מאיה", "קוראים לי מאיה": the next word is a name.
const NAME_INTRO_PATTERN = /(?:my name is|i am called|i'm called|call me|שמי|קוראים לי|השם שלי)\s+[\p{L}'-]+/giu;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Each word of the known names (hers, her coach's), 2+ letters, as a whole word (with up to 3 Hebrew prefix letters: ו/ה/ל/ב/מ/ש/כ). */
function knownNamePattern(knownNames: readonly string[]): RegExp | null {
  const words = [...new Set(knownNames.flatMap((name) => name.split(/[\s-]+/)).map((word) => word.trim()).filter((word) => word.length >= 2))];
  if (words.length === 0) return null;
  return new RegExp(`(?<![\\p{L}])[והלבמשכ]{0,3}(?:${words.map(escapeRegExp).join('|')})(?![\\p{L}])`, 'giu');
}

/**
 * Her own words, safe to send: URLs, emails, phone numbers, dates, years and names (the ones we know — hers and
 * her coach's — and any "my name is …") are replaced by "[removed]"; then trimmed to `maxLength`. A simple pattern
 * pass, not a guarantee: the payload stays small so little can slip through.
 */
export function sanitizeFreeText(
  value: string | undefined,
  { knownNames = [], maxLength = AI_FREE_TEXT_MAX_LENGTH }: { knownNames?: readonly string[]; maxLength?: number } = {},
): string | undefined {
  if (!value) return undefined;
  let text = value
    .replace(URL_PATTERN, REMOVED)
    .replace(EMAIL_PATTERN, REMOVED)
    .replace(NUMERIC_DATE_PATTERN, REMOVED)
    .replace(WORDY_DATE_PATTERN, REMOVED)
    .replace(PHONE_CANDIDATE_PATTERN, (match) => (match.replace(/\D/g, '').length >= PHONE_MIN_DIGITS ? REMOVED : match))
    .replace(YEAR_PATTERN, REMOVED)
    .replace(NAME_INTRO_PATTERN, REMOVED);
  const names = knownNamePattern(knownNames);
  if (names) text = text.replace(names, REMOVED);
  text = text.replace(/\s+/g, ' ').trim();
  // Nothing left but removals: nothing to send.
  if (!text || text.replaceAll(REMOVED, '').replace(/[\s.,;:!?-]/g, '') === '') return undefined;
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}
