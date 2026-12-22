import type { ActivityDetails, ActivityOccurrence, ActivitySchedule, ActivityTypeId, CreateActivityPayload, TraineeActivity, Weekday } from '@sistem/types';

// The add / edit sheet's state, pure (Dec 22): what she typed ↔ the API payloads. Dates 'YYYY-MM-DD' (her zone).

export type ActivityFrequency = 'once' | 'weekly';

/** The details step's duration chips (minutes, the prototype's). */
export const DURATION_CHOICES = [30, 45, 60, 90] as const;

export interface ActivityForm {
  type: ActivityTypeId | null;
  customType: string;
  title: string;
  place: string;
  /** 'HH:MM' or '' */
  time: string;
  /** typed minutes or '' */
  duration: string;
  note: string;
  frequency: ActivityFrequency;
  date: string;
  weekdays: Weekday[];
  endDate: string;
}

/** What is being edited decides which parts of the sheet show. */
export type ActivitySheetMode =
  | { kind: 'create' }
  /** One day of her week (details only; the scope is asked on save for a series). */
  | { kind: 'occurrence'; occurrence: ActivityOccurrence }
  /** The whole series from "My regular activities" (details + days + end). */
  | { kind: 'series'; activity: TraineeActivity };

export function weekdayOf(date: string): Weekday {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as Weekday;
}

export function emptyForm(today: string, date: string = today): ActivityForm {
  return {
    type: null,
    customType: '',
    title: '',
    place: '',
    time: '',
    duration: '',
    note: '',
    // The prototype opens on "recurring" with today's weekday on.
    frequency: 'weekly',
    date,
    weekdays: [weekdayOf(date)],
    endDate: '',
  };
}

function fromDetails(details: ActivityDetails): Pick<ActivityForm, 'type' | 'customType' | 'title' | 'place' | 'time' | 'duration' | 'note'> {
  return {
    type: details.type,
    customType: details.customType ?? '',
    title: details.title ?? '',
    place: details.place ?? '',
    time: details.time ?? '',
    duration: details.durationMin ? String(details.durationMin) : '',
    note: details.note ?? '',
  };
}

export function formFor(mode: ActivitySheetMode, today: string): ActivityForm {
  if (mode.kind === 'create') return emptyForm(today);
  if (mode.kind === 'occurrence') {
    const { occurrence } = mode;
    return { ...emptyForm(today, occurrence.date), ...fromDetails(occurrence), frequency: occurrence.recurring ? 'weekly' : 'once' };
  }
  const { activity } = mode;
  const schedule = activity.schedule;
  return {
    ...emptyForm(today),
    ...fromDetails(activity),
    frequency: schedule.kind,
    ...(schedule.kind === 'once'
      ? { date: schedule.date }
      : { weekdays: [...schedule.weekdays], endDate: schedule.endDate ?? '', date: schedule.startDate }),
  };
}

export function toDetails(form: ActivityForm): ActivityDetails {
  const minutes = Number(form.duration);
  return {
    type: form.type ?? 'other',
    customType: form.type === 'other' ? form.customType.trim() || null : null,
    title: form.title.trim() || null,
    place: form.place.trim() || null,
    time: form.time || null,
    durationMin: form.duration.trim() && Number.isFinite(minutes) ? Math.round(minutes) : null,
    note: form.note.trim() || null,
  };
}

export function toSchedule(form: ActivityForm): ActivitySchedule {
  if (form.frequency === 'once') return { kind: 'once', date: form.date };
  return { kind: 'weekly', weekdays: [...form.weekdays].sort((a, b) => a - b), startDate: form.date, endDate: form.endDate || null };
}

export function toCreatePayload(form: ActivityForm): CreateActivityPayload {
  return { ...toDetails(form), schedule: toSchedule(form) };
}

export type ActivityFormProblem = 'type' | 'customType' | 'days' | null;

/** The checks the sheet can do itself (the server checks everything again). */
export function formProblem(form: ActivityForm, mode: ActivitySheetMode): ActivityFormProblem {
  if (!form.type) return 'type';
  if (form.type === 'other' && !form.customType.trim()) return 'customType';
  const editsSchedule = mode.kind === 'create' || mode.kind === 'series';
  if (editsSchedule && form.frequency === 'weekly' && form.weekdays.length === 0) return 'days';
  return null;
}

/** Tapping the chosen duration again clears it. */
export function toggleDuration(current: string, minutes: number): string {
  return current === String(minutes) ? '' : String(minutes);
}

/** The chips to show: the four choices, plus a saved duration that is none of them (so editing keeps it visible). */
export function durationChips(current: string): number[] {
  const minutes = Number(current);
  const chips: number[] = [...DURATION_CHOICES];
  if (current && Number.isFinite(minutes) && !chips.includes(minutes)) chips.push(minutes);
  return chips.sort((a, b) => a - b);
}

export function toggleWeekday(weekdays: readonly Weekday[], day: Weekday): Weekday[] {
  return weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day].sort((a, b) => a - b);
}
