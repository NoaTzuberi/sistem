import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { sendError } from '../../i18n';
import { localDateString } from '../plans/planWeek';
import { User } from '../users/user.model';
import { DEFAULT_TIMEZONE } from '../users/users.constants';
import {
  ActivityNotFoundError,
  ActivityRequestError,
  createActivity,
  deleteActivity,
  getMyActivityWeek,
  getTraineeActivityWeek,
  listMyDoneDays,
  listMySeries,
  markActivityDone,
  pauseSeries,
  removeOccurrence,
  resumeSeries,
  stopSeries,
  updateActivity,
  updateOccurrence,
} from './activity.service';
import {
  isObject,
  parseDetails,
  parseSchedule,
  validateActivityIdParam,
  validateDateParam,
  validateWeekStartQuery,
} from './activity.validation';

function sendActivityError(res: Response, error: unknown): void {
  if (error instanceof ActivityNotFoundError) sendError(res, 404, error.serverMessage);
  else if (error instanceof ActivityRequestError) sendError(res, 400, error.serverMessage);
  else throw error;
}

/** Runs a handler that names one of her activities (and maybe a day), mapping the activity errors. */
function withActivity(handler: (req: AuthenticatedRequest, res: Response, id: string) => Promise<void>) {
  return async (req: AuthenticatedRequest, res: Response) => {
    const problem = validateActivityIdParam(req.params.activityId) ?? (req.params.date !== undefined ? validateDateParam(req.params.date) : null);
    if (problem) {
      sendError(res, req.params.date !== undefined && !validateActivityIdParam(req.params.activityId) ? 400 : 404, problem);
      return;
    }
    try {
      await handler(req, res, String(req.params.activityId));
    } catch (error) {
      sendActivityError(res, error);
    }
  };
}

async function todayFor(userId: string): Promise<string> {
  const user = await User.findById(userId).select('timezone').lean();
  return localDateString(new Date(), user?.timezone ?? DEFAULT_TIMEZONE);
}

export async function getMyActivities(req: AuthenticatedRequest, res: Response) {
  const problem = validateWeekStartQuery(req.query.weekStart);
  if (problem) {
    sendError(res, 400, problem);
    return;
  }
  res.status(200).json(await getMyActivityWeek(req.userId!, req.query.weekStart as string | undefined));
}

export async function getMyDoneDays(req: AuthenticatedRequest, res: Response) {
  res.status(200).json(await listMyDoneDays(req.userId!));
}

export async function getMySeries(req: AuthenticatedRequest, res: Response) {
  res.status(200).json(await listMySeries(req.userId!));
}

export async function postActivity(req: AuthenticatedRequest, res: Response) {
  if (!isObject(req.body)) {
    sendError(res, 400, 'invalid_body');
    return;
  }
  const details = parseDetails(req.body, { partial: false });
  if (details.error) {
    sendError(res, 400, details.error);
    return;
  }
  const schedule = parseSchedule(req.body.schedule, await todayFor(req.userId!));
  if (schedule.error) {
    sendError(res, 400, schedule.error);
    return;
  }
  try {
    const activity = await createActivity(req.userId!, { details: details.value as Required<typeof details.value>, schedule: schedule.value });
    res.status(201).json({ activity });
  } catch (error) {
    sendActivityError(res, error);
  }
}

export const patchActivity = withActivity(async (req, res, id) => {
  if (!isObject(req.body)) {
    sendError(res, 400, 'invalid_body');
    return;
  }
  const details = parseDetails(req.body, { partial: true });
  if (details.error) {
    sendError(res, 400, details.error);
    return;
  }
  let schedule;
  if (req.body.schedule !== undefined) {
    const parsed = parseSchedule(req.body.schedule, await todayFor(req.userId!));
    if (parsed.error) {
      sendError(res, 400, parsed.error);
      return;
    }
    schedule = parsed.value;
  }
  res.status(200).json({ activity: await updateActivity(req.userId!, id, { details: details.value, schedule }) });
});

export const patchOccurrence = withActivity(async (req, res, id) => {
  const body = req.body as unknown;
  if (!isObject(body) || (body.scope !== 'once' && body.scope !== 'following') || !isObject(body.changes)) {
    sendError(res, 400, 'activity_scope_invalid');
    return;
  }
  const changes = parseDetails(body.changes, { partial: true });
  if (changes.error) {
    sendError(res, 400, changes.error);
    return;
  }
  const activity = await updateOccurrence(req.userId!, id, String(req.params.date), { scope: body.scope, changes: changes.value });
  res.status(200).json({ activity });
});

export const deleteOccurrence = withActivity(async (req, res, id) => {
  await removeOccurrence(req.userId!, id, String(req.params.date));
  res.status(204).end();
});

export const deleteWholeActivity = withActivity(async (req, res, id) => {
  await deleteActivity(req.userId!, id);
  res.status(204).end();
});

export const postStopSeries = withActivity(async (req, res, id) => {
  res.status(200).json({ activity: await stopSeries(req.userId!, id) });
});

export const postPauseSeries = withActivity(async (req, res, id) => {
  res.status(200).json({ activity: await pauseSeries(req.userId!, id) });
});

export const postResumeSeries = withActivity(async (req, res, id) => {
  res.status(200).json({ activity: await resumeSeries(req.userId!, id) });
});

export const putActivityDone = withActivity(async (req, res, id) => {
  const body = req.body as unknown;
  if (!isObject(body) || typeof body.done !== 'boolean') {
    sendError(res, 400, 'invalid_body');
    return;
  }
  await markActivityDone(req.userId!, id, String(req.params.date), body.done);
  res.status(204).end();
});

/** Coach (behind loadCoachTrainee): her week, read-only. */
export async function getTraineeActivities(req: AuthenticatedRequest, res: Response) {
  const problem = validateWeekStartQuery(req.query.weekStart);
  if (problem) {
    sendError(res, 400, problem);
    return;
  }
  res.status(200).json(await getTraineeActivityWeek(req.traineeId!, req.query.weekStart as string | undefined));
}
