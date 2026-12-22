import type {
  ActivityDetails,
  ActivitySchedule,
  ActivityDoneResponse,
  ActivitySeriesResponse,
  ActivityWeekResponse,
  TraineeActivity,
  UpdateOccurrencePayload,
} from '@sistem/types';
import { LocalizedError } from '../../i18n';
import { User } from '../users/user.model';
import { DEFAULT_TIMEZONE } from '../users/users.constants';
import { OnboardingResponse } from '../onboarding/onboardingResponse.model';
import { WorkoutLog } from '../workoutLogs/workoutLog.model';
import { CardioLog } from '../cardio/cardio.model';
import { addDays, localDateString, weekStartOf } from '../plans/planWeek';
import { evaluateAchievementsSafely } from '../achievements/achievement.service';
import { Activity } from './activity.model';
import type { ActivityDocument, ActivityExceptionFields } from './activity.types';
import { ACTIVITY_LIMITS, questionnaireTypes } from './activity.constants';
import { countActiveDays, expandOccurrences, occursOn, seriesStatus, splitSeries, stoppedEndDate } from './activitySchedule';
import type { ActivityFacts } from './activitySchedule';
import { checkCustomType, checkRetiredType, normalizeCustomType } from './activity.validation';

// Her own activities (owner, 2026-12-22). Only she changes them (every write is scoped to traineeId = the caller);
// a coach with a live coaching reads her week through /api/coach (read-only).

export class ActivityNotFoundError extends LocalizedError {}
export class ActivityRequestError extends LocalizedError {}

type LeanActivity = ActivityDocument;

function toFacts(doc: LeanActivity): ActivityFacts {
  const schedule: ActivitySchedule =
    doc.schedule.kind === 'once'
      ? { kind: 'once', date: doc.schedule.date! }
      : { kind: 'weekly', weekdays: [...(doc.schedule.weekdays ?? [])], startDate: doc.schedule.startDate!, endDate: doc.schedule.endDate ?? null };
  return {
    id: String(doc._id),
    type: doc.type,
    customType: doc.customType ?? null,
    title: doc.title ?? null,
    place: doc.place ?? null,
    time: doc.time ?? null,
    durationMin: doc.durationMin ?? null,
    note: doc.note ?? null,
    schedule,
    pauses: doc.pauses ?? [],
    exceptions: doc.exceptions ?? [],
    done: doc.done ?? [],
  };
}

function toPublic(doc: LeanActivity, today: string): TraineeActivity {
  const facts = toFacts(doc);
  return {
    id: facts.id,
    type: facts.type,
    customType: facts.customType ?? null,
    title: facts.title ?? null,
    place: facts.place ?? null,
    time: facts.time ?? null,
    durationMin: facts.durationMin ?? null,
    note: facts.note ?? null,
    schedule: facts.schedule,
    status: seriesStatus(facts, today),
    createdAt: doc.createdAt.toISOString(),
  };
}

async function timezoneOf(traineeId: string): Promise<string> {
  const user = await User.findById(traineeId).select('timezone').lean();
  return user?.timezone ?? DEFAULT_TIMEZONE;
}

async function todayOf(traineeId: string, now: Date): Promise<string> {
  return localDateString(now, await timezoneOf(traineeId));
}

async function findMine(traineeId: string, id: string): Promise<LeanActivity> {
  const doc = await Activity.findOne({ _id: id, traineeId }).lean<LeanActivity>();
  if (!doc) throw new ActivityNotFoundError('activity_not_found');
  return doc;
}

// --- Reading ---------------------------------------------------------------------

/**
 * Her week: every activity day from Sunday to Saturday and the days she was active (a completed workout — plan,
 * free or cardio — or a done activity). `forCoach` leaves out what only her add sheet needs.
 */
async function buildWeek(traineeId: string, weekStart: string | undefined, now: Date, forCoach: boolean): Promise<ActivityWeekResponse> {
  const timezone = await timezoneOf(traineeId);
  const today = localDateString(now, timezone);
  const from = weekStartOf(weekStart ?? today);
  const to = addDays(from, 6);

  // A finished workout's day in her zone: a day either side of the week covers every zone offset.
  const windowStart = new Date(`${addDays(from, -1)}T00:00:00Z`);
  const windowEnd = new Date(`${addDays(to, 2)}T00:00:00Z`);
  const [docs, logs, cardio, onboarding] = await Promise.all([
    Activity.find({ traineeId }).lean<LeanActivity[]>(),
    WorkoutLog.find({ traineeId, status: 'completed', finishedAt: { $gte: windowStart, $lt: windowEnd } }).select('finishedAt').lean(),
    CardioLog.find({ traineeId, date: { $gte: from, $lte: to } }).select('date').lean(),
    forCoach ? null : OnboardingResponse.findOne({ userId: traineeId }).select('answers.preferredActivities').lean(),
  ]);

  const occurrences = expandOccurrences(docs.map(toFacts), from, to);
  const workoutDates = [
    ...logs.flatMap((log) => (log.finishedAt ? [localDateString(log.finishedAt, timezone)] : [])),
    ...cardio.map((log) => log.date),
  ];
  const activityDates = occurrences.filter((occurrence) => occurrence.done).map((occurrence) => occurrence.date);

  return {
    weekStartDate: from,
    today,
    occurrences,
    activeDays: countActiveDays(from, to, workoutDates, activityDates),
    workoutDays: [...new Set(workoutDates.filter((date) => date >= from && date <= to))].sort(),
    ...(forCoach ? {} : { questionnaireTypes: questionnaireTypes(onboarding?.answers?.preferredActivities) }),
  };
}

export function getMyActivityWeek(traineeId: string, weekStart?: string, now: Date = new Date()): Promise<ActivityWeekResponse> {
  return buildWeek(traineeId, weekStart, now, false);
}

/** The coach's read-only view (the route already checked her live coaching). */
export function getTraineeActivityWeek(traineeId: string, weekStart?: string, now: Date = new Date()): Promise<ActivityWeekResponse> {
  return buildWeek(traineeId, weekStart, now, true);
}

/** "My regular activities": every weekly series (active, paused, ended), newest first. */
/**
 * Every day she marked one of her own workouts done (her History tab: calendar dots, list rows), newest first. A day
 * still occurs only if the series covered it (a skipped day keeps no mark).
 */
export async function listMyDoneDays(traineeId: string): Promise<ActivityDoneResponse> {
  const docs = await Activity.find({ traineeId, 'done.0': { $exists: true } }).lean<LeanActivity[]>();
  const occurrences = docs.flatMap((doc) => {
    const facts = toFacts(doc);
    return facts.done.flatMap((mark) => expandOccurrences([facts], mark.date, mark.date).filter((occurrence) => occurrence.done));
  });
  occurrences.sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? ''));
  return { occurrences };
}

export async function listMySeries(traineeId: string, now: Date = new Date()): Promise<ActivitySeriesResponse> {
  const today = await todayOf(traineeId, now);
  const docs = await Activity.find({ traineeId, 'schedule.kind': 'weekly' }).sort({ createdAt: -1 }).lean<LeanActivity[]>();
  return { activities: docs.map((doc) => toPublic(doc, today)) };
}

// --- Writing -----------------------------------------------------------------------

function requireCustomType(details: Pick<ActivityDetails, 'type' | 'customType'>): void {
  const problem = checkCustomType(details);
  if (problem) throw new ActivityRequestError(problem);
}

/** New activities can't be runs; an old run keeps its type (currentType = the saved one, null for a new activity). */
function requireTypeAllowed(type: ActivityDetails['type'] | undefined, currentType: ActivityDetails['type'] | null): void {
  const problem = checkRetiredType(type, currentType);
  if (problem) throw new ActivityRequestError(problem);
}

export async function createActivity(
  traineeId: string,
  payload: { details: ActivityDetails; schedule: ActivitySchedule },
  now: Date = new Date(),
): Promise<TraineeActivity> {
  const details = normalizeCustomType(payload.details);
  requireTypeAllowed(details.type, null);
  requireCustomType(details);
  if ((await Activity.countDocuments({ traineeId })) >= ACTIVITY_LIMITS.maxActivities) {
    throw new ActivityRequestError('activity_too_many', { max: ACTIVITY_LIMITS.maxActivities });
  }
  const doc = await Activity.create({ traineeId, ...details, schedule: payload.schedule });
  return toPublic(doc.toObject() as LeanActivity, await todayOf(traineeId, now));
}

/** The whole activity (a one-off) or the whole series (from her list): fields and / or the schedule. */
export async function updateActivity(
  traineeId: string,
  id: string,
  payload: { details: Partial<ActivityDetails>; schedule?: ActivitySchedule },
  now: Date = new Date(),
): Promise<TraineeActivity> {
  const doc = await findMine(traineeId, id);
  const details = normalizeCustomType(payload.details);
  requireTypeAllowed(details.type, doc.type);
  requireCustomType({ type: details.type ?? doc.type, customType: details.customType !== undefined ? details.customType : (doc.customType ?? null) });
  const $set: Record<string, unknown> = { ...details };
  if (payload.schedule) {
    if (payload.schedule.kind !== doc.schedule.kind) throw new ActivityRequestError('activity_schedule_kind_fixed');
    // A series keeps its start: its past stays as it was.
    if (payload.schedule.kind === 'weekly') {
      const startDate = doc.schedule.startDate!;
      if (payload.schedule.endDate && payload.schedule.endDate < startDate) throw new ActivityRequestError('activity_end_date_invalid');
      $set.schedule = { ...payload.schedule, startDate };
    } else {
      $set.schedule = payload.schedule;
      // A one-off moved to another day: the old day's done mark doesn't follow it.
      if (payload.schedule.date !== doc.schedule.date) $set.done = [];
    }
  }
  const updated = await Activity.findOneAndUpdate({ _id: id, traineeId }, { $set }, { returnDocument: 'after' }).lean<LeanActivity>();
  if (!updated) throw new ActivityNotFoundError('activity_not_found');
  return toPublic(updated, await todayOf(traineeId, now));
}

/**
 * One day of a series: "only this time" stores the day's changes; "from now on" ends the series the day before and
 * starts a new one with the changes (the past keeps its old fields). A one-off has one day: any scope edits it.
 */
export async function updateOccurrence(
  traineeId: string,
  id: string,
  date: string,
  payload: { scope: UpdateOccurrencePayload['scope']; changes: Partial<ActivityDetails> },
  now: Date = new Date(),
): Promise<TraineeActivity> {
  const doc = await findMine(traineeId, id);
  const facts = toFacts(doc);
  if (!occursOn(facts, date)) throw new ActivityNotFoundError('activity_occurrence_not_found');
  const changes = normalizeCustomType(payload.changes);
  requireTypeAllowed(changes.type, doc.type);

  if (facts.schedule.kind === 'once') return updateActivity(traineeId, id, { details: changes }, now);

  if (payload.scope === 'once') {
    const merged = { ...(doc.exceptions.find((entry) => entry.date === date && entry.kind === 'edit')?.changes ?? {}), ...changes };
    requireCustomType({ type: merged.type ?? doc.type, customType: merged.customType !== undefined ? (merged.customType ?? null) : (doc.customType ?? null) });
    const exceptions: ActivityExceptionFields[] = [
      ...doc.exceptions.filter((entry) => entry.date !== date),
      { date, kind: 'edit', changes: merged },
    ];
    const updated = await Activity.findOneAndUpdate({ _id: id, traineeId }, { $set: { exceptions } }, { returnDocument: 'after' }).lean<LeanActivity>();
    return toPublic(updated!, await todayOf(traineeId, now));
  }

  // From now on: the first day of the old series → just change the whole series.
  if (date === facts.schedule.startDate) return updateActivity(traineeId, id, { details: changes }, now);
  const details: ActivityDetails = {
    type: changes.type ?? doc.type,
    customType: changes.customType !== undefined ? changes.customType : (doc.customType ?? null),
    title: changes.title !== undefined ? changes.title : (doc.title ?? null),
    place: changes.place !== undefined ? changes.place : (doc.place ?? null),
    time: changes.time !== undefined ? changes.time : (doc.time ?? null),
    durationMin: changes.durationMin !== undefined ? changes.durationMin : (doc.durationMin ?? null),
    note: changes.note !== undefined ? changes.note : (doc.note ?? null),
  };
  requireCustomType(details);
  const split = splitSeries({ ...facts, schedule: facts.schedule }, date);
  const created = await Activity.create({
    traineeId,
    ...details,
    schedule: split.next.schedule,
    pauses: split.next.pauses,
    // The new series starts clean: the day changes from `date` on belonged to the old fields.
    exceptions: split.next.exceptions.filter((entry) => entry.kind === 'skip'),
    done: split.next.done,
  });
  await Activity.updateOne(
    { _id: id, traineeId },
    { $set: { 'schedule.endDate': split.oldEndDate, exceptions: split.keep.exceptions, done: split.keep.done, pauses: split.keep.pauses } },
  );
  return toPublic(created.toObject() as LeanActivity, await todayOf(traineeId, now));
}

/** "Only this time" delete: one day of a series is skipped; a one-off is deleted. */
export async function removeOccurrence(traineeId: string, id: string, date: string): Promise<void> {
  const doc = await findMine(traineeId, id);
  const facts = toFacts(doc);
  if (!occursOn(facts, date)) throw new ActivityNotFoundError('activity_occurrence_not_found');
  if (facts.schedule.kind === 'once') {
    await Activity.deleteOne({ _id: id, traineeId });
    return;
  }
  const exceptions: ActivityExceptionFields[] = [...doc.exceptions.filter((entry) => entry.date !== date), { date, kind: 'skip', changes: null }];
  await Activity.updateOne(
    { _id: id, traineeId },
    { $set: { exceptions, done: doc.done.filter((mark) => mark.date !== date) } },
  );
  await evaluateAchievementsSafely(traineeId);
}

/** "Delete the whole series" (or a one-off): gone, with its done marks. */
export async function deleteActivity(traineeId: string, id: string): Promise<void> {
  const result = await Activity.deleteOne({ _id: id, traineeId });
  if (result.deletedCount === 0) throw new ActivityNotFoundError('activity_not_found');
}

function requireWeekly(doc: LeanActivity): void {
  if (doc.schedule.kind !== 'weekly') throw new ActivityRequestError('activity_not_a_series');
}

/** "Stop the series": keeps the past, no more days from tomorrow (today stays when it was already done). */
export async function stopSeries(traineeId: string, id: string, now: Date = new Date()): Promise<TraineeActivity> {
  const doc = await findMine(traineeId, id);
  requireWeekly(doc);
  const today = await todayOf(traineeId, now);
  const facts = toFacts(doc);
  const endDate = stoppedEndDate(facts, today);
  // Stopped before it ever started (a future start): nothing to keep.
  if (endDate < doc.schedule.startDate!) {
    await Activity.deleteOne({ _id: id, traineeId });
    return { ...toPublic(doc, today), status: 'ended', schedule: { ...(facts.schedule as Extract<ActivitySchedule, { kind: 'weekly' }>), endDate } };
  }
  const updated = await Activity.findOneAndUpdate(
    { _id: id, traineeId },
    { $set: { 'schedule.endDate': endDate, pauses: doc.pauses.map((pause) => ({ from: pause.from, to: pause.to ?? endDate })) } },
    { returnDocument: 'after' },
  ).lean<LeanActivity>();
  return toPublic(updated!, today);
}

/** Pause: no days from today on until she resumes (past days stay). */
export async function pauseSeries(traineeId: string, id: string, now: Date = new Date()): Promise<TraineeActivity> {
  const doc = await findMine(traineeId, id);
  requireWeekly(doc);
  const today = await todayOf(traineeId, now);
  if (doc.pauses.some((pause) => !pause.to)) return toPublic(doc, today);
  // A day already done today stays: the pause starts tomorrow then.
  const from = doc.done.some((mark) => mark.date === today) ? addDays(today, 1) : today;
  const updated = await Activity.findOneAndUpdate(
    { _id: id, traineeId },
    { $push: { pauses: { from, to: null } } },
    { returnDocument: 'after' },
  ).lean<LeanActivity>();
  return toPublic(updated!, today);
}

export async function resumeSeries(traineeId: string, id: string, now: Date = new Date()): Promise<TraineeActivity> {
  const doc = await findMine(traineeId, id);
  requireWeekly(doc);
  const today = await todayOf(traineeId, now);
  const pauses = doc.pauses
    .map((pause) => (pause.to ? pause : { from: pause.from, to: addDays(today, -1) }))
    // A pause that started today (or later) and ended before it began leaves nothing behind.
    .filter((pause) => pause.to! >= pause.from);
  const updated = await Activity.findOneAndUpdate({ _id: id, traineeId }, { $set: { pauses } }, { returnDocument: 'after' }).lean<LeanActivity>();
  return toPublic(updated!, today);
}

/** Done / not done for one day: today and the last two weeks only (never a day still ahead). */
export async function markActivityDone(traineeId: string, id: string, date: string, done: boolean, now: Date = new Date()): Promise<void> {
  const doc = await findMine(traineeId, id);
  const today = await todayOf(traineeId, now);
  if (date > today || date < addDays(today, -ACTIVITY_LIMITS.doneDaysBack)) throw new ActivityRequestError('activity_done_day_invalid');
  if (!occursOn(toFacts(doc), date)) throw new ActivityNotFoundError('activity_occurrence_not_found');
  const marks = doc.done.filter((mark) => mark.date !== date);
  if (done) marks.push({ date, at: now });
  await Activity.updateOne({ _id: id, traineeId }, { $set: { done: marks } });
  // A done activity can carry a week of her streak (achievement.service: weeks without a coach plan).
  await evaluateAchievementsSafely(traineeId, now);
}

