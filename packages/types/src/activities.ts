// Her own activities (owner, 2026-12-22): pilates, yoga, swimming … that SHE adds — one-off or weekly. Not coach
// content: the coach reads them (read-only, "added by the trainee"). Dates are 'YYYY-MM-DD' in her time zone.

/**
 * The questionnaire's activity ids (onboarding `preferredActivities`, users.constants ACTIVITY_IDS) + the general
 * list's extra ones (walking, spinning, tennis_padel, studio) + other (free text).
 */
export type ActivityTypeId =
  | 'gym_strength_training'
  | 'calisthenics'
  | 'functional_training'
  | 'crossfit'
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'rowing'
  | 'hiking'
  | 'jump_rope'
  | 'yoga'
  | 'pilates'
  | 'mobility'
  | 'dance'
  | 'boxing'
  | 'martial_arts'
  | 'brazilian_jiu_jitsu'
  | 'muay_thai'
  | 'surfing'
  | 'skateboarding'
  | 'climbing'
  | 'skiing'
  | 'snowboarding'
  | 'football_soccer'
  | 'basketball'
  | 'tennis'
  | 'volleyball'
  | 'table_tennis'
  | 'badminton'
  | 'rugby'
  | 'walking'
  | 'spinning'
  | 'tennis_padel'
  | 'studio'
  | 'other';

/** 0 = Sunday … 6 = Saturday (weeks start on Sunday). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ActivitySchedule =
  | { kind: 'once'; date: string }
  | {
      kind: 'weekly';
      weekdays: Weekday[];
      startDate: string;
      /** Last day with an occurrence (inclusive); null = no end. */
      endDate: string | null;
    };

/** What she can set on an activity (and change for one occurrence). */
export interface ActivityDetails {
  type: ActivityTypeId;
  /** "Other": her own words (required then, ≤ 40). */
  customType: string | null;
  /** Optional name (≤ 40); null = the type's label. */
  title: string | null;
  place: string | null;
  /** 'HH:MM' (24 h) or null. */
  time: string | null;
  /** Minutes (5–600) or null. */
  durationMin: number | null;
  note: string | null;
}

export type ActivitySeriesStatus = 'active' | 'paused' | 'ended';

/** One activity (a one-off or a weekly series) — "My regular activities" lists them. */
export interface TraineeActivity extends ActivityDetails {
  id: string;
  schedule: ActivitySchedule;
  /** Weekly only: active / paused (no occurrences while paused) / ended (past its end date). */
  status: ActivitySeriesStatus;
  createdAt: string;
}

/** One day of an activity in a week (a one-off, or a weekly occurrence with its day's changes applied). */
export interface ActivityOccurrence extends ActivityDetails {
  activityId: string;
  date: string;
  recurring: boolean;
  /** This day was changed on its own ("only this time"). */
  edited: boolean;
  done: boolean;
  doneAt: string | null;
}

/** GET /activities?weekStart= (trainee) and GET /coach/trainees/:id/activities?weekStart= (coach, read-only). */
export interface ActivityWeekResponse {
  weekStartDate: string;
  /** Her today (her zone): no done marks on later days. */
  today: string;
  occurrences: ActivityOccurrence[];
  /**
   * Days of the week she was active: a completed workout (plan or free) or a done activity on that day, each day
   * once. The coach's plan completion is NOT changed by activities.
   */
  activeDays: number;
  /** The days (YYYY-MM-DD, this week, her zone) she finished a workout — plan, free or cardio; sorted, each once. */
  workoutDays: string[];
  /** Trainee only: her questionnaire's activities (shown first in the add sheet, "from your questionnaire"). */
  questionnaireTypes?: ActivityTypeId[];
}

/** GET /activities/done: every done day of her own workouts, newest first (her History tab). */
export interface ActivityDoneResponse {
  occurrences: ActivityOccurrence[];
}

/** GET /activities/series: every activity of hers that repeats, newest first. */
export interface ActivitySeriesResponse {
  activities: TraineeActivity[];
}

/** POST /activities */
export interface CreateActivityPayload extends Partial<Omit<ActivityDetails, 'type'>> {
  type: ActivityTypeId;
  schedule: ActivitySchedule;
}

/** PATCH /activities/:id — the whole activity (one-off) or the whole series (from the list). Omitted keeps. */
export interface UpdateActivityPayload extends Partial<ActivityDetails> {
  /** Weekly: new days / end date (the start stays). One-off: a new date. */
  schedule?: ActivitySchedule;
}

/** PATCH /activities/:id/occurrences/:date — "only this time" or "from now on". */
export interface UpdateOccurrencePayload {
  scope: 'once' | 'following';
  changes: Partial<ActivityDetails>;
}

/** PUT /activities/:id/done/:date */
export interface MarkActivityDonePayload {
  done: boolean;
}
