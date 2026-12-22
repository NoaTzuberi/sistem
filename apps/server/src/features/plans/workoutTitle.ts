// Workouts are shown by NAME, never numbered (owner, Dec 22). Plans saved before that may hold the
// builder's old default names ("אימון 2", "Workout 3") or ordinal ones ("אימון ראשון"); every reader
// gets the plain letter of that place instead ("B", "C", "A" — the builder's tab letter). A name the
// coach wrote is returned as it is.

const HEBREW_ORDINALS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני', 'תשיעי', 'עשירי'];
const ENGLISH_ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

const NUMBERED = /^(?:אימון|workout)\s*(?:מס(?:פר|['׳]))?\s*#?\s*(\d{1,2})$/i;
const HEBREW_ORDINAL = new RegExp(`^(?:ה?אימון)\\s+ה?(${HEBREW_ORDINALS.join('|')})$`);
const ENGLISH_ORDINAL = new RegExp(`^(?:the\\s+)?(${ENGLISH_ORDINALS.join('|')})\\s+workout$|^workout\\s+(${ENGLISH_ORDINALS.join('|')})$`, 'i');

function letterOf(place: number): string {
  return place >= 1 && place <= 26 ? String.fromCharCode(64 + place) : String(place);
}

/** The place (1-based) a numbered default name stands for, or null for a real name. */
export function numberedTitlePlace(title: string): number | null {
  const text = title.trim();
  const numbered = NUMBERED.exec(text);
  if (numbered) return Number(numbered[1]) || null;
  const hebrew = HEBREW_ORDINAL.exec(text);
  if (hebrew) return HEBREW_ORDINALS.indexOf(hebrew[1]) + 1;
  const english = ENGLISH_ORDINAL.exec(text);
  if (english) return ENGLISH_ORDINALS.indexOf((english[1] ?? english[2]).toLowerCase()) + 1;
  return null;
}

/** The title every screen shows: a numbered default name → its letter; anything else unchanged. */
export function displayWorkoutTitle(title: string): string {
  const place = numberedTitlePlace(title);
  return place === null ? title : letterOf(place);
}
