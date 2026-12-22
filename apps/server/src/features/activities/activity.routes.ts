import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.middleware';
import {
  deleteOccurrence,
  deleteWholeActivity,
  getMyActivities,
  getMyDoneDays,
  getMySeries,
  patchActivity,
  patchOccurrence,
  postActivity,
  postPauseSeries,
  postResumeSeries,
  postStopSeries,
  putActivityDone,
} from './activity.controller';

// Her own activities (owner, 2026-12-22): trainee only, every call scoped to the caller. Her coach reads her week
// through /api/coach/trainees/:id/activities (read-only).
export const activitiesRouter = Router();

activitiesRouter.use(requireAuth, requireRole('trainee'));

activitiesRouter.get('/', getMyActivities);
activitiesRouter.get('/series', getMySeries);
activitiesRouter.get('/done', getMyDoneDays);
activitiesRouter.post('/', postActivity);
activitiesRouter.patch('/:activityId', patchActivity);
activitiesRouter.delete('/:activityId', deleteWholeActivity);
activitiesRouter.post('/:activityId/stop', postStopSeries);
activitiesRouter.post('/:activityId/pause', postPauseSeries);
activitiesRouter.post('/:activityId/resume', postResumeSeries);
activitiesRouter.patch('/:activityId/occurrences/:date', patchOccurrence);
activitiesRouter.delete('/:activityId/occurrences/:date', deleteOccurrence);
activitiesRouter.put('/:activityId/done/:date', putActivityDone);
