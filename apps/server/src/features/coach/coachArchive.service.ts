import type { Types } from 'mongoose';
import type { CoachArchivedTrainee, CoachArchivedTraineeResponse, WorkoutLog as PublicWorkoutLog } from '@sistem/types';
import { User } from '../users/user.model';
import { OnboardingResponse } from '../onboarding/onboardingResponse.model';
import { toMyOnboarding } from '../onboarding/onboarding.service';
import { Coaching } from '../coachings/coaching.model';
import { endCoaching } from '../coachings/coaching.service';
import type { LeanCoaching } from '../coachings/coaching.service';
import { WorkoutLog } from '../workoutLogs/workoutLog.model';
import { attachLogDetails, toPublicWorkoutLog } from '../workoutLogs/workoutLog.service';
import { emitAppEvent } from '../../events/appEvents';
import { Plan } from '../plans/plan.model';
import { PlanBlock } from '../plans/planBlock.model';
import { AiRecommendation } from '../aiRecommendations/aiRecommendation.model';
import { NutritionPlan } from '../nutrition/nutritionPlan.model';
import { Notification } from '../notifications/notification.model';

// Ending a coaching and the coach's read-only archive of it. Access after the end is decided here and in
// loadCoachArchivedTrainee — never by the UI: only records of THAT coaching from before its end, no photos
// (her profile photo, Daily Pump, body / meal photos), nothing trainee-owned she adds later.

type LeanLog = Parameters<typeof toPublicWorkoutLog>[0];

/**
 * Ends the live coaching (after loadCoachTrainee: it is this coach's). Her account, plans and logs stay;
 * she is notified. Returns the end time — or null when it had already ended (a double tap).
 */
export async function endCoachingByCoach(coachId: string, traineeId: string, coachingId: string, now: Date = new Date()): Promise<Date | null> {
  if (!(await endCoaching(coachingId, now))) return null;
  emitAppEvent('coaching.ended', { coachingId, traineeId, coachId, endedAt: now, endedBy: 'coach' });
  return now;
}

interface ArchiveRow {
  coaching: LeanCoaching;
  user: { _id: Types.ObjectId; name: string; email: string; timezone: string };
}

/** Her newest completed workout of each coaching, up to its end. */
async function lastCompletedByCoaching(coachings: LeanCoaching[]): Promise<Map<string, Date>> {
  if (coachings.length === 0) return new Map();
  const rows = await WorkoutLog.aggregate<{ _id: Types.ObjectId; at: Date }>([
    { $match: { coachingId: { $in: coachings.map((coaching) => coaching._id) }, status: 'completed' } },
    { $group: { _id: '$coachingId', at: { $max: { $ifNull: ['$finishedAt', '$startedAt'] } } } },
  ]);
  const ends = new Map(coachings.map((coaching) => [String(coaching._id), coaching.endedAt]));
  const latest = new Map<string, Date>();
  for (const row of rows) {
    const end = ends.get(String(row._id));
    if (end && row.at <= end) latest.set(String(row._id), row.at);
  }
  return latest;
}

function toArchivedTrainee({ coaching, user }: ArchiveRow, lastCompletedAt: Date | null): CoachArchivedTrainee {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    coachingId: String(coaching._id),
    coachingStartedAt: coaching.startedAt.toISOString(),
    coachingEndedAt: (coaching.endedAt ?? coaching.updatedAt).toISOString(),
    lastCompletedAt: lastCompletedAt?.toISOString() ?? null,
  };
}

/**
 * Her ended coachings — one per trainee (the newest ending), newest first. A trainee who came back
 * with a new invite is in the live list instead, so she is left out here.
 */
export async function listArchivedTrainees(coachId: string): Promise<CoachArchivedTrainee[]> {
  const [ended, liveTraineeIds] = await Promise.all([
    Coaching.find({ coachId, status: 'ended', coachRemovedAt: null }).sort({ endedAt: -1 }).lean<LeanCoaching[]>(),
    Coaching.distinct('traineeId', { coachId, live: true }),
  ]);
  const live = new Set(liveTraineeIds.map(String));
  const newest = new Map<string, LeanCoaching>();
  for (const coaching of ended) {
    const key = String(coaching.traineeId);
    if (!live.has(key) && !newest.has(key)) newest.set(key, coaching);
  }
  const coachings = [...newest.values()];
  const [users, lastCompleted] = await Promise.all([
    User.find({ _id: { $in: coachings.map((coaching) => coaching.traineeId) } }).select('name email timezone').lean<ArchiveRow['user'][]>(),
    lastCompletedByCoaching(coachings),
  ]);
  const byId = new Map(users.map((user) => [String(user._id), user]));
  return coachings.flatMap((coaching) => {
    const user = byId.get(String(coaching.traineeId));
    return user ? [toArchivedTrainee({ coaching, user }, lastCompleted.get(String(coaching._id)) ?? null)] : [];
  });
}

/** After loadCoachArchivedTrainee (it set the ended coaching): her card + the questionnaire. */
export async function getArchivedTrainee(traineeId: string, coachingId: string): Promise<CoachArchivedTraineeResponse['trainee']> {
  const [user, coaching, response] = await Promise.all([
    User.findById(traineeId),
    Coaching.findById(coachingId).lean<LeanCoaching>(),
    OnboardingResponse.findOne({ userId: traineeId }).lean(),
  ]);
  if (!user || !coaching) throw new Error('Trainee disappeared after the archive check.');
  const lastCompleted = await lastCompletedByCoaching([coaching]);
  return {
    ...toArchivedTrainee({ coaching, user }, lastCompleted.get(coachingId) ?? null),
    onboarding: response || user.onboardingStatus !== 'not_started' ? toMyOnboarding(user, response) : null,
  };
}

/**
 * The ended coaching's workout logs from before its end — her free workouts are trainee-owned, so they
 * are left out — and no Daily Pump photo (private photos end with the coaching).
 */
export async function listArchivedWorkoutLogs(coachingId: string): Promise<PublicWorkoutLog[]> {
  const coaching = await Coaching.findById(coachingId).select('endedAt').lean();
  if (!coaching?.endedAt) return [];
  const logs = await WorkoutLog.find({ coachingId, status: { $ne: 'abandoned' }, startedAt: { $lte: coaching.endedAt } })
    .sort({ startedAt: -1 })
    .lean<LeanLog[]>();
  const publicLogs = logs.map((log) => ({ ...toPublicWorkoutLog(log), pumpPhoto: null }));
  await attachLogDetails(publicLogs);
  return publicLogs;
}

/**
 * The coach deletes an ended trainee from HER archive (owner, Dec 22). Every ended coaching of this pair
 * is marked removed (the trainee's own history still reads through it — her account, her logs, her
 * photos, her body data and the plans she was sent all stay), and the coach-side data of those
 * coachings goes: unpublished drafts (+ their empty multi-week groups), the nutrition working copy, AI
 * drafts, and the coach's own notifications about her. Answers how many coachings were removed
 * (0 = nothing to remove: a double tap or a live trainee — the middleware already refused those).
 */
export async function removeArchivedTrainee(coachId: string, traineeId: string, now: Date = new Date()): Promise<number> {
  const coachings = await Coaching.find({ coachId, traineeId, status: 'ended', coachRemovedAt: null }).select('_id').lean();
  if (coachings.length === 0) return 0;
  const coachingIds = coachings.map((coaching) => coaching._id);

  await Promise.all([
    Plan.deleteMany({ coachingId: { $in: coachingIds }, status: 'draft' }),
    NutritionPlan.deleteMany({ coachingId: { $in: coachingIds } }),
    AiRecommendation.deleteMany({ coachingId: { $in: coachingIds } }),
    Notification.deleteMany({ userId: coachId, 'data.traineeId': traineeId }),
  ]);
  // A multi-week group with no week left (all were drafts) goes too.
  const blocksInUse = await Plan.distinct('blockId', { coachingId: { $in: coachingIds }, blockId: { $exists: true } });
  await PlanBlock.deleteMany({ coachingId: { $in: coachingIds }, _id: { $nin: blocksInUse } });

  const result = await Coaching.updateMany({ _id: { $in: coachingIds }, coachRemovedAt: null }, { $set: { coachRemovedAt: now } });
  return result.modifiedCount;
}
