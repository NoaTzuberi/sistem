import mongoose from 'mongoose';
import type { BankHomeEquipment, BankLevel, BankLocation, BankSubcategory } from '@sistem/types';
import { msg, type ServerMessage } from '../../i18n';
import { parseSavePlanPayload, type PlanProblem, type PlanWorkoutInputFields } from '../plans/plan.validation';
import {
  BANK_HOME_EQUIPMENT_IDS,
  BANK_LEVEL_IDS,
  BANK_LOCATION_IDS,
  BANK_SUBCATEGORY_IDS,
  MAX_BANK_TITLE_LENGTH,
  TEMPLATE_STATUS_IDS,
} from './workoutBank.constants';

export interface BankFieldsValue {
  title?: string;
  location?: BankLocation;
  /** null = clear (a gym workout has none). */
  homeEquipment?: BankHomeEquipment | null;
  subcategory?: BankSubcategory;
  level?: BankLevel;
}

export interface BankSaveValue extends BankFieldsValue {
  workout?: PlanWorkoutInputFields;
}

type Parsed<T> = { value: T; issues: [] } | { value: null; issues: PlanProblem[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readEnum<T extends string>(raw: Record<string, unknown>, field: string, ids: readonly string[], problems: ServerMessage[]): T | undefined {
  const value = raw[field];
  if (value === undefined) return undefined;
  if (typeof value === 'string' && ids.includes(value)) return value as T;
  problems.push(msg('bank_field_invalid'));
  return undefined;
}

/**
 * A coach's save to her bank: the bank fields and the workout (the same rules as a plan workout —
 * parseSavePlanPayload — so it copies back into a plan unchanged). `requireWorkout` on create.
 */
export function parseBankSavePayload(body: unknown, requireWorkout: boolean): Parsed<BankSaveValue> {
  if (!isRecord(body)) return { value: null, issues: [msg('bank_field_invalid')] };
  const problems: ServerMessage[] = [];
  let title: string | undefined;
  if (body.title !== undefined) {
    if (typeof body.title === 'string' && body.title.trim() && body.title.trim().length <= MAX_BANK_TITLE_LENGTH) title = body.title.trim();
    else problems.push(msg('bank_title_invalid', { max: MAX_BANK_TITLE_LENGTH }));
  }
  const location = readEnum<BankLocation>(body, 'location', BANK_LOCATION_IDS, problems);
  const homeEquipment = body.homeEquipment === null ? null : readEnum<BankHomeEquipment>(body, 'homeEquipment', BANK_HOME_EQUIPMENT_IDS, problems);
  const subcategory = readEnum<BankSubcategory>(body, 'subcategory', BANK_SUBCATEGORY_IDS, problems);
  const level = readEnum<BankLevel>(body, 'level', BANK_LEVEL_IDS, problems);

  let workout: PlanWorkoutInputFields | undefined;
  if (body.workout !== undefined || requireWorkout) {
    // A bank workout keeps the coach's full name (up to MAX_BANK_TITLE_LENGTH — her sheets have longer names
    // than a plan workout's 40): the plan rules check everything else.
    const rawWorkout = isRecord(body.workout) ? body.workout : undefined;
    const rawTitle = typeof rawWorkout?.title === 'string' ? rawWorkout.title.trim() : '';
    const parsed = parseSavePlanPayload({ workouts: [rawWorkout ? { ...rawWorkout, title: rawTitle ? 'x' : '' } : body.workout] });
    if (!parsed.value) return { value: null, issues: [...problems, ...parsed.issues.map(({ workoutIndex: _w, ...issue }) => issue)] };
    if (rawTitle.length > MAX_BANK_TITLE_LENGTH) problems.push(msg('bank_title_invalid', { max: MAX_BANK_TITLE_LENGTH }));
    workout = { ...parsed.value.workouts[0], title: rawTitle };
    if (workout.kind === 'cardio' || workout.kind === 'external' || workout.exercises.length === 0) problems.push(msg('bank_workout_needs_exercises'));
  }
  if (problems.length > 0) return { value: null, issues: problems };
  return { value: { title, location, homeEquipment, subcategory, level, workout }, issues: [] };
}

export function parseBankStatus(body: unknown): (typeof TEMPLATE_STATUS_IDS)[number] | null {
  return isRecord(body) && typeof body.status === 'string' && (TEMPLATE_STATUS_IDS as readonly string[]).includes(body.status)
    ? (body.status as (typeof TEMPLATE_STATUS_IDS)[number])
    : null;
}

export function isBankId(id: unknown): id is string {
  return typeof id === 'string' && mongoose.isValidObjectId(id);
}
