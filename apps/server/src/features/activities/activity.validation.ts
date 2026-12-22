import type { ActivityDetails, ActivitySchedule, ActivityTypeId, Weekday } from '@sistem/types';
import mongoose from 'mongoose';
import { addDays, isDateString } from '../plans/planWeek';
import { msg, type ServerMessage } from '../../i18n';
import { ACTIVITY_LIMITS, ACTIVITY_TYPE_IDS, RETIRED_ACTIVITY_TYPE_IDS } from './activity.constants';

type Parsed<T> = { value: T; error?: undefined } | { value?: undefined; error: ServerMessage };

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A trimmed optional text: '' / null = none; too long = an error. */
function readText(value: unknown, max: number): { ok: true; value: string | null } | { ok: false } {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (trimmed.length > max) return { ok: false };
  return { ok: true, value: trimmed || null };
}

const DETAIL_KEYS = ['type', 'customType', 'title', 'place', 'time', 'durationMin', 'note'] as const;

/** Her fields (all of them on create; any of them on a change — omitted keeps). */
export function parseDetails(body: Record<string, unknown>, { partial }: { partial: boolean }): Parsed<Partial<ActivityDetails>> {
  const value: Partial<ActivityDetails> = {};
  if (body.type !== undefined || !partial) {
    if (!(ACTIVITY_TYPE_IDS as readonly unknown[]).includes(body.type)) return { error: msg('activity_type_invalid') };
    value.type = body.type as ActivityTypeId;
  }
  const texts: [keyof ActivityDetails & ('customType' | 'title' | 'place' | 'note'), number, Parameters<typeof msg>[0]][] = [
    ['customType', ACTIVITY_LIMITS.customType, 'activity_custom_type_invalid'],
    ['title', ACTIVITY_LIMITS.title, 'activity_title_invalid'],
    ['place', ACTIVITY_LIMITS.place, 'activity_place_invalid'],
    ['note', ACTIVITY_LIMITS.note, 'activity_note_invalid'],
  ];
  for (const [key, max, code] of texts) {
    if (body[key] === undefined && partial) continue;
    const read = readText(body[key], max);
    if (!read.ok) return { error: msg(code, { max }) };
    value[key] = read.value;
  }
  if (body.time !== undefined || !partial) {
    if (body.time === null || body.time === undefined || body.time === '') value.time = null;
    else if (typeof body.time === 'string' && TIME_PATTERN.test(body.time)) value.time = body.time;
    else return { error: msg('activity_time_invalid') };
  }
  if (body.durationMin !== undefined || !partial) {
    const minutes = body.durationMin;
    if (minutes === null || minutes === undefined) value.durationMin = null;
    else if (
      typeof minutes === 'number' &&
      Number.isInteger(minutes) &&
      minutes >= ACTIVITY_LIMITS.minDurationMin &&
      minutes <= ACTIVITY_LIMITS.maxDurationMin
    ) {
      value.durationMin = minutes;
    } else {
      return { error: msg('activity_duration_invalid', { min: ACTIVITY_LIMITS.minDurationMin, max: ACTIVITY_LIMITS.maxDurationMin }) };
    }
  }
  return { value };
}

/** "Other" needs her words; any other type keeps none. */
export function checkCustomType(details: Pick<ActivityDetails, 'type' | 'customType'>): ServerMessage | null {
  if (details.type === 'other' && !details.customType) return msg('activity_custom_type_required');
  return null;
}

/** A retired type (running) only on an activity that already has it: never on a new one, never changed to it. */
export function checkRetiredType(type: ActivityTypeId | undefined, currentType: ActivityTypeId | null): ServerMessage | null {
  if (type && RETIRED_ACTIVITY_TYPE_IDS.includes(type) && type !== currentType) return msg('activity_type_retired');
  return null;
}

/** Drops the other type's free text, so a changed type never keeps stale words. */
export function normalizeCustomType<T extends Partial<ActivityDetails>>(details: T): T {
  if (details.type && details.type !== 'other') return { ...details, customType: null };
  return details;
}

/**
 * The schedule: a one-off date, or weekdays (1–7 distinct) from a start date with an optional end ≥ start. Dates
 * within a month back and a year ahead of her today.
 */
export function parseSchedule(raw: unknown, today: string): Parsed<ActivitySchedule> {
  if (!isObject(raw)) return { error: msg('activity_schedule_invalid') };
  const earliest = addDays(today, -ACTIVITY_LIMITS.maxDaysBack);
  const latest = addDays(today, ACTIVITY_LIMITS.maxDaysAhead);
  const inWindow = (date: unknown): date is string => isDateString(date) && date >= earliest && date <= latest;

  if (raw.kind === 'once') {
    if (!inWindow(raw.date)) return { error: msg('activity_date_invalid') };
    return { value: { kind: 'once', date: raw.date } };
  }
  if (raw.kind === 'weekly') {
    const weekdays = raw.weekdays;
    if (
      !Array.isArray(weekdays) ||
      weekdays.length === 0 ||
      weekdays.length > 7 ||
      new Set(weekdays).size !== weekdays.length ||
      !weekdays.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    ) {
      return { error: msg('activity_weekdays_invalid') };
    }
    if (!inWindow(raw.startDate)) return { error: msg('activity_date_invalid') };
    let endDate: string | null = null;
    if (raw.endDate !== null && raw.endDate !== undefined) {
      if (!isDateString(raw.endDate) || raw.endDate < raw.startDate || raw.endDate > latest) return { error: msg('activity_end_date_invalid') };
      endDate = raw.endDate;
    }
    return {
      value: { kind: 'weekly', weekdays: [...(weekdays as Weekday[])].sort((a, b) => a - b), startDate: raw.startDate, endDate },
    };
  }
  return { error: msg('activity_schedule_invalid') };
}

export function validateActivityIdParam(id: unknown): ServerMessage | null {
  return typeof id === 'string' && mongoose.isValidObjectId(id) ? null : msg('activity_not_found');
}

export function validateDateParam(date: unknown): ServerMessage | null {
  return isDateString(date) ? null : msg('activity_date_invalid');
}

export function validateWeekStartQuery(value: unknown): ServerMessage | null {
  return value === undefined || isDateString(value) ? null : msg('activity_date_invalid');
}

export { isObject, DETAIL_KEYS };
