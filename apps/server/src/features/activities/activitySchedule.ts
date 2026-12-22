import type { ActivityDetails, ActivityOccurrence, ActivitySchedule, ActivitySeriesStatus, Weekday } from '@sistem/types';
import { addDays, daysBetween } from '../plans/planWeek';
import type { ActivityDetailsFields, ActivityDoneFields, ActivityExceptionFields, ActivityPauseFields } from './activity.types';

// THE rules of her activities' days (owner, 2026-12-22) — pure: no clock, no database. Dates are 'YYYY-MM-DD' in her
// time zone; weeks start on Sunday (weekday 0).

/** What the rules read of an activity (a lean document fits). */
export interface ActivityFacts extends ActivityDetailsFields {
  id: string;
  schedule: ActivitySchedule;
  pauses: readonly ActivityPauseFields[];
  exceptions: readonly ActivityExceptionFields[];
  done: readonly ActivityDoneFields[];
}

/** 0 = Sunday … 6 = Saturday, from the date alone (no time zone involved). */
export function weekdayOf(date: string): Weekday {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as Weekday;
}

export function isPausedOn(pauses: readonly ActivityPauseFields[], date: string): boolean {
  return pauses.some((pause) => pause.from <= date && (!pause.to || date <= pause.to));
}

/** The schedule says this day (before a day's own removal): a one-off's date, or a series day inside its range. */
export function scheduledOn(activity: Pick<ActivityFacts, 'schedule' | 'pauses'>, date: string): boolean {
  const { schedule } = activity;
  if (schedule.kind === 'once') return schedule.date === date;
  if (date < schedule.startDate) return false;
  if (schedule.endDate && date > schedule.endDate) return false;
  if (!schedule.weekdays.includes(weekdayOf(date))) return false;
  return !isPausedOn(activity.pauses, date);
}

/** A day she can see: scheduled and not removed on its own. */
export function occursOn(activity: ActivityFacts, date: string): boolean {
  if (!scheduledOn(activity, date)) return false;
  return !activity.exceptions.some((exception) => exception.date === date && exception.kind === 'skip');
}

function details(activity: ActivityDetailsFields): ActivityDetails {
  return {
    type: activity.type,
    customType: activity.customType ?? null,
    title: activity.title ?? null,
    place: activity.place ?? null,
    time: activity.time ?? null,
    durationMin: activity.durationMin ?? null,
    note: activity.note ?? null,
  };
}

/** Its fields on one day: the series', with that day's own changes on top. */
export function detailsOn(activity: ActivityFacts, date: string): { details: ActivityDetails; edited: boolean } {
  const edit = activity.exceptions.find((exception) => exception.date === date && exception.kind === 'edit');
  const base = details(activity);
  if (!edit?.changes) return { details: base, edited: false };
  const changes = Object.fromEntries(Object.entries(edit.changes).filter(([, value]) => value !== undefined));
  return { details: { ...base, ...changes } as ActivityDetails, edited: true };
}

/** Every day of these activities from `from` to `to` (inclusive), by date then time (no time last). */
export function expandOccurrences(activities: readonly ActivityFacts[], from: string, to: string): ActivityOccurrence[] {
  const days = daysBetween(from, to);
  const occurrences: ActivityOccurrence[] = [];
  for (const activity of activities) {
    for (let offset = 0; offset <= days; offset += 1) {
      const date = addDays(from, offset);
      if (!occursOn(activity, date)) continue;
      const { details: shown, edited } = detailsOn(activity, date);
      const done = activity.done.find((mark) => mark.date === date);
      occurrences.push({
        ...shown,
        activityId: activity.id,
        date,
        recurring: activity.schedule.kind === 'weekly',
        edited,
        done: Boolean(done),
        doneAt: done ? done.at.toISOString() : null,
      });
    }
  }
  return occurrences.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
}

/** A series: ended once its last day is behind her, paused while a pause is open, else active. One-offs: active. */
export function seriesStatus(activity: Pick<ActivityFacts, 'schedule' | 'pauses'>, today: string): ActivitySeriesStatus {
  const { schedule } = activity;
  if (schedule.kind === 'once') return schedule.date < today ? 'ended' : 'active';
  if (schedule.endDate && schedule.endDate < today) return 'ended';
  if (activity.pauses.some((pause) => !pause.to)) return 'paused';
  return 'active';
}

/**
 * "Stop the series": the past stays, nothing from tomorrow on. Today stays when she already marked it done; else
 * today goes too. Never moves an end that is already earlier.
 */
export function stoppedEndDate(activity: ActivityFacts, today: string): string {
  const keepToday = activity.done.some((mark) => mark.date === today);
  const end = keepToday ? today : addDays(today, -1);
  const current = activity.schedule.kind === 'weekly' ? activity.schedule.endDate : null;
  return current && current < end ? current : end;
}

/**
 * "From now on" on `date`: the old series ends the day before (its past, done marks and day changes stay with it);
 * the new one starts on `date` with the changes. Exceptions / done marks from `date` on move to the new series.
 */
export function splitSeries(
  activity: ActivityFacts & { schedule: Extract<ActivitySchedule, { kind: 'weekly' }> },
  date: string,
): {
  oldEndDate: string;
  next: { schedule: Extract<ActivitySchedule, { kind: 'weekly' }>; exceptions: ActivityExceptionFields[]; done: ActivityDoneFields[]; pauses: ActivityPauseFields[] };
  keep: { exceptions: ActivityExceptionFields[]; done: ActivityDoneFields[]; pauses: ActivityPauseFields[] };
} {
  const before = (entry: { date: string }) => entry.date < date;
  return {
    oldEndDate: addDays(date, -1),
    next: {
      schedule: { kind: 'weekly', weekdays: [...activity.schedule.weekdays], startDate: date, endDate: activity.schedule.endDate },
      exceptions: activity.exceptions.filter((entry) => !before(entry)),
      done: activity.done.filter((entry) => !before(entry)),
      // An open pause (or one reaching past the split) continues on the new series.
      pauses: activity.pauses.filter((pause) => !pause.to || pause.to >= date).map((pause) => ({ from: pause.from < date ? date : pause.from, to: pause.to ?? null })),
    },
    keep: {
      exceptions: activity.exceptions.filter(before),
      done: activity.done.filter(before),
      pauses: activity.pauses.filter((pause) => pause.from < date).map((pause) => ({ from: pause.from, to: pause.to && pause.to < date ? pause.to : addDays(date, -1) })),
    },
  };
}

/** Days in [from, to] she was active: a workout finished that day or an activity marked done for it. Each day once. */
export function countActiveDays(from: string, to: string, workoutDates: readonly string[], activityDoneDates: readonly string[]): number {
  return new Set([...workoutDates, ...activityDoneDates].filter((date) => date >= from && date <= to)).size;
}
