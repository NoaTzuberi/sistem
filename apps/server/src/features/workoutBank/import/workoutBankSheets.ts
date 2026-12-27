import type { XlsxSheet } from './xlsxReader';
import {
  parseExerciseName,
  parseRest,
  parseSets,
  parseTarget,
  type ParsedName,
  type ParsedRest,
  type ParsedSets,
  type ParsedTarget,
} from './workoutBankCells';

/**
 * Turns the coach's workout-bank sheets into workouts (pure). Two layouts exist:
 * - gym: one row per exercise, the workout's name repeated in its first column;
 * - home: a merged section-title row per workout, then its rows (first column = a short name).
 * Columns are found by their Hebrew header words, never by position.
 */

export type BankLocation = 'gym' | 'home';
export type HomeEquipment = 'none' | 'home_gear';
export type BankSubcategory = 'lower' | 'upper' | 'full_body' | 'glutes' | 'legs' | 'core' | 'back' | 'aerobic' | 'warmup';
export type BankLevel = 'beginner' | 'experienced' | 'any';
export type BankEquipment =
  | 'barbell' | 'smith' | 'machines' | 'cables' | 'dumbbells' | 'bands' | 'loop_band' | 'trx' | 'bottles' | 'bench' | 'none';
export type CircuitKind = 'interval' | 'amrap' | 'warmup';

export interface ParsedCircuit {
  kind: CircuitKind;
  /** Header label as written ("EMOM", "AMRAP"). */
  label?: string;
  rounds?: number;
  workSec?: number;
  restSec?: number;
  blocks?: number;
  blockSec?: number;
  restBetweenBlocksSec?: number;
  totalMin?: number;
}

export interface ParsedRow {
  row: number;
  patternLabel?: string;
  muscleLabel?: string;
  name: ParsedName;
  equipmentText?: string;
  sets: ParsedSets | null;
  target: ParsedTarget | null;
  rest: ParsedRest | null;
  notes?: string;
  optional: boolean;
  raw: { sets?: string; target?: string; rest?: string };
}

export interface ParsedWorkout {
  key: string;
  title: string;
  sectionTitle?: string;
  sheetTitle?: string;
  sheetSubtitle?: string;
  source: { file: string; sheet: string; firstRow: number; lastRow: number };
  location: BankLocation;
  homeEquipment?: HomeEquipment;
  subcategory: BankSubcategory | null;
  focus: string[];
  focusText?: string;
  level: BankLevel;
  levelText?: string;
  circuit?: ParsedCircuit;
  equipment: BankEquipment[];
  rows: ParsedRow[];
  warnings: string[];
}

type Field = 'workout' | 'level' | 'focus' | 'muscle' | 'pattern' | 'exercise' | 'equipment' | 'sets' | 'target' | 'rest' | 'notes';

// Header words → field. Order matters: "דגשי ביצוע" (notes) before "דגש האימון" (focus).
const HEADER_RULES: [Field, RegExp][] = [
  ['notes', /דגשי/],
  ['focus', /דגש האימון/],
  ['workout', /שם האימון|גרסת אימון/],
  ['level', /רמת/],
  ['muscle', /קבוצת שריר/],
  ['exercise', /שם התרגיל/],
  ['equipment', /ציוד/],
  ['sets', /סטים/],
  ['target', /חזרות/],
  ['rest', /מנוחה/],
  ['pattern', /תבנית|סוג תרגיל|דפוס|מספר תרגיל/],
];

export function classifyFile(fileName: string): { location: BankLocation; homeEquipment?: HomeEquipment } {
  if (/חדר כושר/.test(fileName)) return { location: 'gym' };
  if (/ללא ציוד/.test(fileName)) return { location: 'home', homeEquipment: 'none' };
  return { location: 'home', homeEquipment: 'home_gear' };
}

export function parseLevel(text: string | undefined): { level: BankLevel; warning?: string } {
  if (!text) return { level: 'any' };
  if (/מנוסה/.test(text)) return { level: 'experienced' };
  if (/חדשה/.test(text) && /ביניים/.test(text)) return { level: 'beginner', warning: `level "${text}" read as beginner` };
  if (/חדשה/.test(text)) return { level: 'beginner' };
  return { level: 'any', warning: `unknown level "${text}"` };
}

export function parseSubcategory(text: string, location: BankLocation): BankSubcategory | null {
  if (/חימום/.test(text)) return 'warmup';
  if (/אירובי|EMOM|AMRAP/.test(text)) return 'aerobic';
  if (/פול באדי|full body/i.test(text)) return 'full_body';
  // Home split workouts are named by their focus; gym ones by the body half.
  if (location === 'home') {
    if (/דגש ישבן|^ישבן/.test(text)) return 'glutes';
    if (/דגש רגליים|^רגליים/.test(text)) return 'legs';
    if (/דגש בטן|בטן וליבה/.test(text)) return 'core';
    if (/דגש גב|^גב/.test(text)) return 'back';
  }
  if (/פלג גוף תחתון/.test(text)) return 'lower';
  if (/פלג גוף עליון|גרסה [A-C]/.test(text)) return 'upper';
  return null;
}

// "+ תרגיל מבודד לישבן" / "+ פינישר ישבן": a glute finisher on another focus, not a glute workout.
const GLUTE_FINISHER = /(?:תוספת\s+)?(?:תרגיל\s+)?(?:מבודד|פינישר)\s+ל?ישבן/;

export function parseFocus(text: string): string[] {
  const focus = new Set<string>();
  if (GLUTE_FINISHER.test(text)) focus.add('glute_finisher');
  text = text.replace(new RegExp(GLUTE_FINISHER.source, 'g'), ' ');
  if (/ישבן/.test(text)) focus.add('glutes');
  if (/רגליים|קוואדס|המסטרינג/.test(text)) focus.add('legs');
  if (/בטן|ליבה/.test(text)) focus.add('core');
  if (/דגש גב|שרשרת אחורית/.test(text)) focus.add('posterior');
  if (/חד-צדדי/.test(text)) focus.add('unilateral');
  if (/עצימות|מתפרץ|נפיצ/.test(text)) focus.add('power');
  if (/יציבות|שליטה/.test(text)) focus.add('stability');
  return [...focus];
}

const EQUIPMENT_RULES: [BankEquipment, RegExp][] = [
  ['smith', /סמית'|smith/i],
  ['barbell', /מוט חופשי|במוט|barbell|מוט W|EZ-Bar/i],
  ['machines', /מכונה|במכונה|machine|לג פרס|leg press|האק|hack|pec deck|כיסא קפטן|captain/i],
  ['cables', /כבל|פולי|cable|pulldown|pushdown|face pull/i],
  ['dumbbells', /משקולות יד|משקולת|dumbbell|משקולות ביתיות|\bDB\b/i],
  ['loop_band', /גומיית בד|לופ|loop/i],
  ['bands', /גומיי?ה|גומיית התנגדות|band/i],
  ['trx', /TRX/],
  ['bottles', /בקבוק/],
  ['bench', /ספסל|bench|כיסא רומי|roman chair|קופסה/i],
];

const HOME_GEAR: BankEquipment[] = ['dumbbells', 'loop_band', 'bands', 'trx', 'bottles'];

/** Home workouts only ever list home gear ("Banded Lat Pulldown" is not a cable machine); no-equipment = none. */
export function detectEquipment(text: string, location: BankLocation = 'gym', homeEquipment?: HomeEquipment): BankEquipment[] {
  if (location === 'home' && homeEquipment === 'none') return ['none'];
  const found = EQUIPMENT_RULES.filter(([, rule]) => rule.test(text)).map(([id]) => id);
  return location === 'home' ? found.filter((id) => HOME_GEAR.includes(id)) : found;
}

/** "(24 דקות – 6 סבבים, 40 שנ' עבודה / 20 שנ' מנוחה)" · "(20 דקות – 4 בלוקים של 4 דקות, דקה מנוחה בין בלוקים)". */
export function parseCircuitHeader(text: string): ParsedCircuit | undefined {
  const num = (re: RegExp) => {
    const m = re.exec(text);
    return m ? Number(m[1]) : undefined;
  };
  if (/AMRAP/.test(text)) {
    const blocks = /(\d+)\s*בלוקים של\s*(\d+)\s*דקות/.exec(text);
    return {
      kind: 'amrap',
      label: 'AMRAP',
      totalMin: num(/(\d+)\s*דקות/),
      blocks: blocks ? Number(blocks[1]) : undefined,
      blockSec: blocks ? Number(blocks[2]) * 60 : undefined,
      restBetweenBlocksSec: /דקה מנוחה בין בלוקים/.test(text) ? 60 : num(/(\d+)\s*שנ['׳]?\s*מנוחה בין/),
    };
  }
  if (/EMOM|סבבים/.test(text)) {
    return {
      kind: 'interval',
      label: /EMOM/.test(text) ? 'EMOM' : undefined,
      totalMin: num(/(\d+)\s*דקות/),
      rounds: num(/(\d+)\s*סבבים/),
      workSec: num(/(\d+)\s*שנ['׳]?\s*עבודה/),
      restSec: num(/(\d+)\s*שנ['׳]?\s*מנוחה/),
    };
  }
  if (/חימום/.test(text)) return { kind: 'warmup', totalMin: num(/(\d+)\s*(?:דקות|דק['׳])/) };
  return undefined;
}

function isSectionRow(cells: Map<string, string>, firstColumn: string, merges: string[], rowNumber: number): boolean {
  if (cells.size !== 1 || !cells.has(firstColumn)) return false;
  return merges.some((ref) => ref.startsWith(`${firstColumn}${rowNumber}:`)) || cells.size === 1;
}

/** Rough minutes: reps ≈ 3 s each (per side doubles), timed sets as written, rest at its low end. */
export function estimateMinutes(workout: Pick<ParsedWorkout, 'rows' | 'circuit'>): number {
  const c = workout.circuit;
  if (c?.totalMin) return c.totalMin;
  let seconds = 0;
  for (const row of workout.rows) {
    const sets = row.sets?.min ?? 1;
    const t = row.target;
    const sides = t?.perSide === 'leg' || t?.perSide === 'side' || t?.perSide === 'direction' ? 2 : 1;
    const parts = Math.max(1, row.name.parts.length);
    const work = !t ? 40 : t.kind === 'time' ? t.minSec * sides : Math.round(((t.min + t.max) / 2) * 3 * sides);
    seconds += sets * (work * parts + (row.rest?.minSec ?? 60));
  }
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

export function parseWorkbookSheets(fileName: string, sheets: XlsxSheet[]): ParsedWorkout[] {
  const { location, homeEquipment } = classifyFile(fileName);
  const workouts: ParsedWorkout[] = [];

  for (const sheet of sheets) {
    const rowNumbers = [...sheet.rows.keys()].sort((a, b) => a - b);
    const headerRow = rowNumbers.find((n) => [...sheet.rows.get(n)!.values()].some((v) => /שם התרגיל/.test(v)));
    if (headerRow === undefined) continue;

    const columns = new Map<Field, string>();
    for (const [column, text] of sheet.rows.get(headerRow)!) {
      const rule = HEADER_RULES.find(([field, re]) => re.test(text) && !columns.has(field));
      if (rule) columns.set(rule[0], column);
    }
    const firstColumn = [...sheet.rows.get(headerRow)!.keys()].sort()[0];
    const workoutColumn = columns.get('workout') ?? firstColumn;
    const before = rowNumbers.filter((n) => n < headerRow);
    const sheetTitle = before.length ? sheet.rows.get(before[0])?.get(firstColumn) : undefined;
    const subtitleRow = before[1] !== undefined ? sheet.rows.get(before[1]) : undefined;
    const sheetSubtitle = subtitleRow && subtitleRow.size === 1 ? subtitleRow.get(firstColumn) : undefined;

    let section: string | undefined;
    const byKey = new Map<string, ParsedWorkout>();
    for (const n of rowNumbers.filter((r) => r > headerRow)) {
      const cells = sheet.rows.get(n)!;
      if (isSectionRow(cells, firstColumn, sheet.merges, n)) {
        section = cells.get(firstColumn);
        continue;
      }
      const get = (field: Field) => {
        const column = columns.get(field);
        return column ? cells.get(column) : undefined;
      };
      const exerciseCell = get('exercise');
      const workoutName = get('workout');
      if (!exerciseCell || !workoutName) continue;

      const key = `${fileName}|${sheet.name}|${workoutName}`;
      let workout = byKey.get(key);
      if (!workout) {
        const classifyText = `${workoutName} ${section ?? ''}`;
        const level = parseLevel(get('level'));
        workout = {
          key,
          title: workoutName,
          sectionTitle: section,
          sheetTitle,
          sheetSubtitle,
          source: { file: fileName, sheet: sheet.name, firstRow: n, lastRow: n },
          location,
          homeEquipment,
          subcategory: parseSubcategory(classifyText, location),
          focus: parseFocus(`${get('focus') ?? ''} ${classifyText}`),
          focusText: get('focus'),
          level: level.level,
          levelText: get('level'),
          circuit: parseCircuitHeader(`${section ?? ''} ${workoutName}`),
          equipment: [],
          rows: [],
          warnings: level.warning ? [level.warning] : [],
        };
        byKey.set(key, workout);
        workouts.push(workout);
      }
      workout.source.lastRow = n;
      const raw = { sets: get('sets'), target: get('target'), rest: get('rest') };
      const patternLabel = get('pattern');
      const muscleLabel = get('muscle');
      workout.rows.push({
        row: n,
        patternLabel,
        muscleLabel,
        name: parseExerciseName(exerciseCell),
        equipmentText: get('equipment'),
        sets: parseSets(raw.sets),
        target: parseTarget(raw.target),
        rest: parseRest(raw.rest),
        notes: get('notes'),
        optional: /אופציונלי/.test(`${muscleLabel ?? ''} ${patternLabel ?? ''}`),
        raw,
      });
    }

    for (const workout of byKey.values()) {
      const text = workout.rows.map((r) => `${r.name.label} ${r.equipmentText ?? ''}`).join(' ');
      const equipment = detectEquipment(text, location, homeEquipment);
      workout.equipment = equipment.length ? equipment : ['none'];
      // A warm-up row says "dynamic warm-up" in its own name too.
      if (!workout.circuit && workout.subcategory === 'warmup') workout.circuit = { kind: 'warmup' };
      if (workout.circuit?.kind === 'warmup') {
        workout.circuit = { ...workout.circuit, rounds: 1, workSec: 60, restSec: 0, totalMin: workout.circuit.totalMin ?? workout.rows.length };
      }
    }
  }
  return workouts;
}
