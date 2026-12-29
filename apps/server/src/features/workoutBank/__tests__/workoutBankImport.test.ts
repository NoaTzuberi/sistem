import { describe, expect, it } from 'vitest';
import { formatDateSerial } from '../import/xlsxReader';
import { expandEnglishOptions, parseExerciseName, parseRest, parseSets, parseTarget } from '../import/workoutBankCells';
import { detectEquipment, parseCircuitHeader, parseFocus, parseLevel, parseSubcategory } from '../import/workoutBankSheets';
import { matchName, nameScore, prepareLibrary } from '../import/workoutBankMatch';

describe('xlsx date cells', () => {
  it('shows a "d-m" date the way Excel displays it (ranges typed into the sheet)', () => {
    expect(formatDateSerial(46366, 'd-m')).toBe('10-12');
    expect(formatDateSerial(46364, 'd-m')).toBe('8-12');
    expect(formatDateSerial(46303, 'd-m')).toBe('8-10');
    expect(formatDateSerial(46301, 'd-m')).toBe('6-10');
    expect(formatDateSerial(46083, 'd-m')).toBe('2-3');
  });
});

describe('cells', () => {
  it('reads sets, rounds and blocks', () => {
    expect(parseSets('3')).toEqual({ min: 3, max: 3, unit: 'sets', extra: undefined });
    expect(parseSets('6 סבבים')).toMatchObject({ min: 6, unit: 'rounds' });
    expect(parseSets("4 בלוקים (מקס' סבבים ב-4 דק')")).toMatchObject({ min: 4, unit: 'blocks', extra: "(מקס' סבבים ב-4 דק')" });
    expect(parseSets('2-3')).toMatchObject({ min: 2, max: 3 });
  });

  it('reads reps, steps, time and per side', () => {
    expect(parseTarget('12-15 חזרות לכל רגל')).toEqual({ kind: 'reps', min: 12, max: 15, unit: 'reps', perSide: 'leg', extra: undefined });
    expect(parseTarget('10 צעדים לכל כיוון')).toMatchObject({ kind: 'reps', min: 10, unit: 'steps', perSide: 'direction' });
    expect(parseTarget('30 שניות רצופות')).toMatchObject({ kind: 'time', minSec: 30, maxSec: 30 });
    expect(parseTarget('45-60 שניות')).toMatchObject({ kind: 'time', minSec: 45, maxSec: 60 });
    // Her bracket stays as written; it is never read into "per side".
    expect(parseTarget("40 שנ' (20 שנ' לכל רגל)")).toEqual({ kind: 'time', minSec: 40, maxSec: 40, perSide: undefined, extra: "(20 שנ' לכל רגל)" });
    expect(parseTarget('12-15 חזרות (או 30 שניות)')).toMatchObject({ kind: 'reps', min: 12, max: 15, extra: '(או 30 שניות)' });
    // Her words stay: "רצופות" is kept, as written.
    expect(parseTarget('30 שניות רצופות')).toMatchObject({ kind: 'time', minSec: 30, extra: 'רצופות' });
    expect(parseTarget('16-20 טפיחות (8-10 לכל צד)')).toMatchObject({ unit: 'taps', min: 16, max: 20 });
  });

  it('reads rest, "none" and when it applies', () => {
    expect(parseRest("90-120 שנ'")).toEqual({ minSec: 90, maxSec: 120, when: undefined, extra: undefined });
    expect(parseRest('ללא')).toMatchObject({ minSec: 0, maxSec: 0 });
    expect(parseRest('ללא מנוחה')).toMatchObject({ minSec: 0 });
    expect(parseRest("60 שנ' בסוף הסופר-סט")).toMatchObject({ minSec: 60, when: 'after_superset' });
    expect(parseRest("60 שנ' בין בלוקים")).toMatchObject({ minSec: 60, when: 'between_blocks' });
  });

  it('splits options, alternatives and pairs', () => {
    expect(expandEnglishOptions('Lying / Seated Leg Curl')).toEqual(['Lying Leg Curl', 'Seated Leg Curl']);
    expect(expandEnglishOptions("Hanging / Captain's Chair Leg Raises")).toEqual(['Hanging Leg Raises', "Captain's Chair Leg Raises"]);
    expect(expandEnglishOptions('Leg Press / Hack Squat Machine')).toEqual(['Leg Press', 'Hack Squat Machine']);

    // A Hebrew "או" before the bracket only describes the bracket's options.
    const curl = parseExerciseName('כפיפת ברכיים במכונה בשכיבה או בישיבה (Lying / Seated Leg Curl)');
    expect(curl.parts[0].options.map((o) => o.en)).toEqual(['Lying Leg Curl', 'Seated Leg Curl']);
    // One phrase (its order differs from the English): her Hebrew stays whole on every option.
    expect(curl.parts[0].options.map((o) => o.he)).toEqual(['כפיפת ברכיים במכונה בשכיבה או בישיבה', 'כפיפת ברכיים במכונה בשכיבה או בישיבה']);
    const press = parseExerciseName('לחיצת חזה בשכיבה עם משקולות יד או מוט (Flat Barbell / Dumbbell Bench Press)');
    expect(press.parts[0].options[0]).toEqual({ he: 'לחיצת חזה בשכיבה עם משקולות יד או מוט', en: 'Flat Barbell Bench Press' });
    // Full names on both sides pair up.
    const squat = parseExerciseName('סקוואט קפיצה או סקוואט מהיר (Jump Squat / Fast Squat)');
    expect(squat.parts[0].options).toEqual([{ he: 'סקוואט קפיצה', en: 'Jump Squat' }, { he: 'סקוואט מהיר', en: 'Fast Squat' }]);

    const stepUp = parseExerciseName('סטפ-אפ גבוה על קופסה/ספסל עם משקולות (Weighted Step-Up) או סקוואט בולגרי');
    expect(stepUp.parts[0].options).toEqual([{ he: 'סטפ-אפ גבוה על קופסה/ספסל עם משקולות', en: 'Weighted Step-Up' }, { he: 'סקוואט בולגרי' }]);

    const pair = parseExerciseName('פשיטת מרפק בכבל עם חבל (Rope Tricep Pushdown) + כיפוף מרפק בכבל (Cable Bicep Curl)');
    expect(pair.parts.map((p) => p.options[0].en)).toEqual(['Rope Tricep Pushdown', 'Cable Bicep Curl']);
    expect(parseExerciseName('הנפת רגליים בשכיבה על ספסל + Cable Crunches').parts[1].options).toEqual([{ en: 'Cable Crunches' }]);
    expect(parseExerciseName('פינישר – סופר-סט פולסים של גשר ישבן').parts).toHaveLength(1);
  });
});

describe('workout fields', () => {
  it('classifies level, subcategory, focus, equipment and circuits', () => {
    expect(parseLevel('מתאמנת חדשה / ביניים')).toMatchObject({ level: 'beginner' });
    expect(parseLevel('מתאמנת מנוסה').level).toBe('experienced');
    expect(parseLevel(undefined).level).toBe('any');
    expect(parseSubcategory("פלג גוף תחתון – דגש ישבן א'", 'home')).toBe('glutes');
    expect(parseSubcategory("אופציה 1: פלג גוף תחתון א'", 'gym')).toBe('lower');
    expect(parseSubcategory("אימון כוח אירובי א' (EMOM)", 'home')).toBe('aerobic');
    expect(parseFocus('פלג גוף עליון – דגש בטן (ליבה + תרגיל מבודד לישבן)')).toEqual(['glute_finisher', 'core']);
    expect(detectEquipment('משיכת פולי עליון בגומייה מעוגנת (Banded Lat Pulldown)', 'home', 'home_gear')).toEqual(['bands']);
    expect(detectEquipment('anything', 'home', 'none')).toEqual(['none']);
    expect(parseCircuitHeader("(24 דקות – 6 סבבים, 40 שנ' עבודה / 20 שנ' מנוחה) EMOM")).toMatchObject({ kind: 'interval', rounds: 6, workSec: 40, restSec: 20 });
    expect(parseCircuitHeader('AMRAP (20 דקות – 4 בלוקים של 4 דקות, דקה מנוחה בין בלוקים)')).toMatchObject({
      kind: 'amrap',
      blocks: 4,
      blockSec: 240,
      restBetweenBlocksSec: 60,
    });
  });
});

describe('library matching', () => {
  const library = prepareLibrary([
    { id: '1', name: 'Romanian Deadlift', aliases: [], equipment: ['barbell'], isPrimaryVariant: true, familyId: 'f1' },
    { id: '2', name: 'Lying leg curl', aliases: [], equipment: ['machine'], isPrimaryVariant: true, familyId: 'f2' },
    { id: '3', name: 'HM Lying Leg Curls', aliases: [], equipment: ['machine'], isPrimaryVariant: false, familyId: 'f2' },
    { id: '4', name: 'Glute Kickback', aliases: [], equipment: ['bodyweight'], isPrimaryVariant: true, familyId: 'f3' },
  ]);

  it('normalizes spellings and uses the equipment field', () => {
    expect(nameScore('Push-Ups', 'Push-up')).toBe(1);
    expect(matchName('Barbell RDL', library)).toMatchObject({ status: 'matched', best: { id: '1' } });
  });

  it('matches the primary of library copies, keeps doubtful pairs for the coach', () => {
    expect(matchName('Lying Leg Curl', library)).toMatchObject({ status: 'matched', best: { id: '2' } });
    expect(matchName('Cable Glute Kickback', library).status).toBe('unsure');
    expect(matchName('Clamshell', library).status).toBe('create');
  });
});
