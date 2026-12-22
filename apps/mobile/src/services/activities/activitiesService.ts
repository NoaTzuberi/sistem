import { createActivitiesApi, createCoachActivitiesApi } from '@sistem/api-client';
import { apiClient } from '../api/apiClient';

// Her own activities (Dec 22) and the coach mode's read-only view of a trainee's.
export const {
  getActivityWeek,
  listDoneActivities,
  listActivitySeries,
  createActivity,
  updateActivity,
  updateActivityOccurrence,
  deleteActivityOccurrence,
  deleteActivity,
  stopActivitySeries,
  pauseActivitySeries,
  resumeActivitySeries,
  markActivityDone,
} = createActivitiesApi(apiClient);

export const { getTraineeActivityWeek } = createCoachActivitiesApi(apiClient);
