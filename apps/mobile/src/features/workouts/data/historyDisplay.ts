import type { ActivityOccurrence, Language, TraineePlan, WorkoutLog } from '@sistem/types';
import { activityColor, addDaysToDate, dateFormat, fill, sharedCopy, todayInTimezone } from '@sistem/shared';
import type { ActivityColor } from '@sistem/shared';
import { workoutColorClass } from '../../home/data/homeDisplay';
import { isFreeLog } from './freeWorkout';
import { letterOf } from './weekPlanDisplay';

// The Workouts screen's "History" tab as plain functions: her completed logs and her own done workouts (Dec 23)
// placed on her calendar (dates in her stored time zone), filtered and grouped by plan week (Sunday weeks).

export type HistoryFilter = 'all' | 'plan' | 'free' | 'pr';
export const HISTORY_FILTERS: HistoryFilter[] = ['all', 'plan', 'free', 'pr'];

const DAYS_IN_WEEK = 7;
const SECONDS_PER_MINUTE = 60;

export interface HistoryLog {
  kind: 'log';
  log: WorkoutLog;
  /** 'YYYY-MM-DD' of the finish, in her zone. */
  date: string;
  /** The identity color of the planned workout (its place in its plan); null for a free workout or a workout gone from the plan. */
  colorClass: string | null;
  letter: string | null;
  isFree: boolean;
  /** Finished with sets left not done. */
  isPartial: boolean;
  prCount: number;
  durationSec: number;
}

/** One of her own workouts she marked done (pilates, swimming…): no log screen, its type's color + icon. */
export interface HistoryActivity {
  kind: 'activity';
  occurrence: ActivityOccurrence;
  date: string;
  color: ActivityColor;
  durationSec: number;
  prCount: 0;
}

export type HistoryEntry = HistoryLog | HistoryActivity;

/** 'YYYY-MM' */
export type MonthKey = string;

function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function weekStartOf(date: string): string {
  return addDaysToDate(date, -dayOfWeek(date));
}

export function monthOf(date: string): MonthKey {
  return date.slice(0, 7);
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + count, 1));
  return date.toISOString().slice(0, 7);
}

/** Her completed logs, newest first, each with its day, color and tags. */
export function toHistoryLogs(logs: WorkoutLog[], plans: TraineePlan[], timeZone: string): HistoryLog[] {
  const places = new Map<string, number>();
  for (const plan of plans) plan.workouts.forEach((workout, index) => places.set(`${plan.id}:${workout.id}`, index));

  return logs
    .filter((log) => log.status === 'completed')
    .map((log) => {
      const isFree = isFreeLog(log);
      const place = isFree ? undefined : places.get(`${log.planId}:${log.workoutId}`);
      const finishedAt = log.finishedAt ?? log.startedAt;
      return {
        kind: 'log' as const,
        log,
        date: todayInTimezone(timeZone, new Date(finishedAt)),
        colorClass: place === undefined ? null : workoutColorClass(place),
        letter: place === undefined ? null : letterOf(place),
        isFree,
        isPartial: log.sets.some((set) => !set.completed),
        prCount: log.stats?.prCount ?? log.personalRecords?.length ?? 0,
        durationSec: log.stats?.durationSec ?? 0,
      };
    })
    .sort((a, b) => (b.log.finishedAt ?? b.log.startedAt).localeCompare(a.log.finishedAt ?? a.log.startedAt));
}

/** Her own done workouts, newest first (the server's order). */
export function toHistoryActivities(occurrences: readonly ActivityOccurrence[]): HistoryActivity[] {
  return occurrences.map((occurrence) => ({
    kind: 'activity',
    occurrence,
    date: occurrence.date,
    color: activityColor(occurrence.type),
    durationSec: (occurrence.durationMin ?? 0) * SECONDS_PER_MINUTE,
    prCount: 0,
  }));
}

/** Logs and her own workouts in one list: newest day first; on a day, logs (newest first) then her own. */
export function mergeHistory(logs: readonly HistoryLog[], activities: readonly HistoryActivity[]): HistoryEntry[] {
  const order = (entry: HistoryEntry) => (entry.kind === 'log' ? logs.indexOf(entry) : logs.length + activities.indexOf(entry));
  return [...logs, ...activities].sort((a, b) => b.date.localeCompare(a.date) || order(a) - order(b));
}

/** Her own workouts show only under "all" (they're neither from the plan nor free strength, and have no records). */
export function matchesFilter(item: HistoryEntry, filter: HistoryFilter): boolean {
  if (item.kind === 'activity') return filter === 'all';
  if (filter === 'plan') return !item.isFree;
  if (filter === 'free') return item.isFree;
  if (filter === 'pr') return item.prCount > 0;
  return true;
}

export interface CalendarDay {
  date: string;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  /** Her workouts that day, newest first (unfiltered: the calendar always shows every workout). */
  logs: HistoryLog[];
  /** Her own workouts done that day. */
  activities: HistoryActivity[];
  /** A personal record that day. */
  hasPr: boolean;
}

/** Whole weeks, Sunday first, covering the month (leading / trailing days of the next and previous months). */
export function buildMonthGrid(month: MonthKey, items: HistoryLog[], today: string, activities: readonly HistoryActivity[] = []): CalendarDay[] {
  const first = `${month}-01`;
  const last = addDaysToDate(`${addMonths(month, 1)}-01`, -1);
  const start = weekStartOf(first);
  const end = addDaysToDate(weekStartOf(last), DAYS_IN_WEEK - 1);
  const byDate = new Map<string, HistoryLog[]>();
  for (const item of items) byDate.set(item.date, [...(byDate.get(item.date) ?? []), item]);
  const ownByDate = new Map<string, HistoryActivity[]>();
  for (const item of activities) ownByDate.set(item.date, [...(ownByDate.get(item.date) ?? []), item]);

  const days: CalendarDay[] = [];
  for (let date = start; date <= end; date = addDaysToDate(date, 1)) {
    days.push({
      date,
      inMonth: monthOf(date) === month,
      isToday: date === today,
      isFuture: date > today,
      logs: byDate.get(date) ?? [],
      activities: ownByDate.get(date) ?? [],
      hasPr: (byDate.get(date) ?? []).some((item) => item.prCount > 0),
    });
  }
  return days;
}

export interface LogWeekGroup {
  weekStartDate: string;
  items: HistoryEntry[];
  totalSec: number;
  /** The week before's total (same filter), for the header's bar. */
  previousSec: number;
}

/** Newest week first; items keep their order (newest first). `all` = the whole (filtered) list, for last week's totals. */
export function groupByWeek(items: HistoryEntry[], all: readonly HistoryEntry[] = items): LogWeekGroup[] {
  const totals = new Map<string, number>();
  for (const item of all) totals.set(weekStartOf(item.date), (totals.get(weekStartOf(item.date)) ?? 0) + item.durationSec);
  const groups: LogWeekGroup[] = [];
  for (const item of items) {
    const weekStartDate = weekStartOf(item.date);
    let group = groups.find((entry) => entry.weekStartDate === weekStartDate);
    if (!group) {
      group = { weekStartDate, items: [], totalSec: 0, previousSec: totals.get(addDaysToDate(weekStartDate, -DAYS_IN_WEEK)) ?? 0 };
      groups.push(group);
    }
    group.items.push(item);
    group.totalSec += item.durationSec;
  }
  return groups;
}

/** A week header's bar: this week's minutes against the week before (full when it matched or beat it). */
export function weekBarRatio(group: LogWeekGroup): number {
  if (group.totalSec <= 0) return 0;
  return group.previousSec > 0 ? Math.min(1, group.totalSec / group.previousSec) : 1;
}

/** One month in numbers: workouts (logs + her own), active days, minutes. */
export function monthSummary(month: MonthKey, entries: readonly HistoryEntry[]): { count: number; activeDays: number; minutes: number } {
  const inMonth = entries.filter((entry) => monthOf(entry.date) === month);
  return {
    count: inMonth.length,
    activeDays: new Set(inMonth.map((entry) => entry.date)).size,
    minutes: Math.round(inMonth.reduce((sum, entry) => sum + entry.durationSec, 0) / SECONDS_PER_MINUTE),
  };
}

/** 'יום ג׳, 22 בדצמ׳' / 'Tue, Dec 22' — a calendar day's title. */
export function formatDayTitle(date: string, language: Language): string {
  return dateFormat(language, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${date}T00:00:00Z`));
}

/** '2 h 14 min' / '45 min' — a week's total time (shared duration words). */
export function formatTotalTime(totalSec: number, language: Language): string {
  const minutes = Math.round(totalSec / SECONDS_PER_MINUTE);
  const copy = sharedCopy[language].duration;
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? fill(copy.hoursMinutes, { h: hours, m: minutes % 60 }) : fill(copy.minutes, { m: minutes });
}

export function minutesOf(durationSec: number): number {
  return Math.round(durationSec / SECONDS_PER_MINUTE);
}

/** 'October 2026' */
export function formatMonthTitle(month: MonthKey, language: Language): string {
  return dateFormat(language, { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${month}-01T00:00:00Z`));
}

/** 'October' */
export function formatMonthName(month: MonthKey, language: Language): string {
  return dateFormat(language, { timeZone: 'UTC', month: 'long' }).format(new Date(`${month}-01T00:00:00Z`));
}

/** 'Tue, 13 Oct' — a log's day in her zone. */
export function formatLogDay(iso: string, timeZone: string, language: Language): string {
  return dateFormat(language, { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
}

/** '18:40' in her zone. */
export function formatLogTime(iso: string, timeZone: string, language: Language): string {
  return dateFormat(language, { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

/** The day of the month, for a calendar cell. */
export function dayNumber(date: string): number {
  return Number(date.slice(8, 10));
}
