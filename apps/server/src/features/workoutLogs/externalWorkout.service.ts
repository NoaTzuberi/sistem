import type { WorkoutLog as PublicWorkoutLog } from '@sistem/types';
import { emitAppEvent } from '../../events/appEvents';
import { Plan } from '../plans/plan.model';
import { PlanNotFoundError } from '../plans/plan.service';
import type { LeanPlan } from '../plans/plan.service';
import { weekStartOf } from '../plans/planWeek';
import { todayFor } from '../plans/traineePlan.service';
import { coachingIdsOf } from '../coachings/coaching.service';
import { evaluateAchievementsSafely } from '../achievements/achievement.service';
import { WorkoutLog } from './workoutLog.model';
import { WorkoutLogNotFoundError, attachLogDetails, toPublicWorkoutLog } from './workoutLog.service';
import { WorkoutNotStartableError } from './workoutSession.service';
import type { WorkoutLogDocument } from './workoutLog.types';

// An external workout (Dec 22): a title only (+ day / note) — e.g. a studio Pilates class. She marks it done
// in one tap; that is a completed log without sets, so status, streaks, counts and the coach's feed treat it
// like any finished workout. Same "doable" rule as a strength workout: a live coaching's published plan of
// THIS week, once.

type LeanLog = WorkoutLogDocument & { _id: unknown };

const EMPTY_STATS = { durationSec: 0, totalVolume: 0, setsCompleted: 0, prCount: 0 };

async function findExternalWorkout(traineeId: string, planId: string, workoutId: string) {
  const plan = await Plan.findOne({ _id: planId, traineeId, status: 'published', coachingId: { $in: await coachingIdsOf(traineeId) } }).lean<LeanPlan>();
  const workout = plan?.workouts.find((candidate) => String(candidate._id) === workoutId);
  if (!plan || !workout || workout.kind !== 'external') throw new PlanNotFoundError('workout_not_found');
  return { plan, workout };
}

export async function markExternalWorkoutDone(traineeId: string, planId: string, workoutId: string, now: Date = new Date()): Promise<PublicWorkoutLog> {
  const [{ plan, workout }, today] = await Promise.all([findExternalWorkout(traineeId, planId, workoutId), todayFor(traineeId, now)]);
  if (plan.weekStartDate !== weekStartOf(today)) throw new WorkoutNotStartableError('workout_not_this_week');
  if (await WorkoutLog.exists({ traineeId, planId, workoutId, status: 'completed' })) {
    throw new WorkoutNotStartableError('workout_already_done');
  }

  const created = await WorkoutLog.create({
    traineeId,
    planId,
    coachingId: plan.coachingId,
    workoutId,
    workoutTitle: workout.title,
    status: 'completed',
    startedAt: now,
    finishedAt: now,
    sets: [],
    stats: EMPTY_STATS,
  });
  await evaluateAchievementsSafely(traineeId, now);
  emitAppEvent('workout.completed', { logId: String(created._id), traineeId, workoutTitle: workout.title, finishedAt: now });

  const log = toPublicWorkoutLog(created.toObject() as LeanLog as Parameters<typeof toPublicWorkoutLog>[0]);
  await attachLogDetails([log]);
  return log;
}

/**
 * "Not done after all": only an external workout's log, only this week. It is set aside like a discarded
 * session (kept, hidden from her lists) — achievements it unlocked stay (they are never revoked).
 */
export async function undoExternalWorkoutDone(traineeId: string, logId: string, now: Date = new Date()): Promise<void> {
  const log = await WorkoutLog.findOne({ _id: logId, traineeId, status: 'completed' }).lean<LeanLog>();
  if (!log || log.source === 'free' || !log.planId || !log.workoutId) throw new WorkoutLogNotFoundError('workout_log_not_found');
  const [{ plan }, today] = await Promise.all([findExternalWorkout(traineeId, String(log.planId), String(log.workoutId)), todayFor(traineeId, now)]);
  if (plan.weekStartDate !== weekStartOf(today)) throw new WorkoutNotStartableError('workout_not_this_week');
  await WorkoutLog.updateOne({ _id: logId, status: 'completed' }, { $set: { status: 'abandoned' } });
}
