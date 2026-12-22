import type { AxiosInstance } from 'axios';
import type {
  ActivityDoneResponse,
  ActivityOccurrence,
  ActivitySeriesResponse,
  ActivityWeekResponse,
  CreateActivityPayload,
  TraineeActivity,
  UpdateActivityPayload,
  UpdateOccurrencePayload,
} from '@sistem/types';

// Her own activities (Dec 22): /api/activities (trainee only). The coach reads her week read-only.

export function createActivitiesApi(client: AxiosInstance) {
  async function getActivityWeek(weekStart?: string): Promise<ActivityWeekResponse> {
    const { data } = await client.get<ActivityWeekResponse>('/activities', { params: weekStart ? { weekStart } : undefined });
    return data;
  }

  /** Every day she marked one of her own workouts done, newest first (History). */
  async function listDoneActivities(): Promise<ActivityOccurrence[]> {
    const { data } = await client.get<ActivityDoneResponse>('/activities/done');
    return data.occurrences;
  }

  async function listActivitySeries(): Promise<TraineeActivity[]> {
    const { data } = await client.get<ActivitySeriesResponse>('/activities/series');
    return data.activities;
  }

  async function createActivity(payload: CreateActivityPayload): Promise<TraineeActivity> {
    const { data } = await client.post<{ activity: TraineeActivity }>('/activities', payload);
    return data.activity;
  }

  async function updateActivity(id: string, payload: UpdateActivityPayload): Promise<TraineeActivity> {
    const { data } = await client.patch<{ activity: TraineeActivity }>(`/activities/${id}`, payload);
    return data.activity;
  }

  async function updateActivityOccurrence(id: string, date: string, payload: UpdateOccurrencePayload): Promise<TraineeActivity> {
    const { data } = await client.patch<{ activity: TraineeActivity }>(`/activities/${id}/occurrences/${date}`, payload);
    return data.activity;
  }

  async function deleteActivityOccurrence(id: string, date: string): Promise<void> {
    await client.delete(`/activities/${id}/occurrences/${date}`);
  }

  async function deleteActivity(id: string): Promise<void> {
    await client.delete(`/activities/${id}`);
  }

  async function stopActivitySeries(id: string): Promise<TraineeActivity> {
    const { data } = await client.post<{ activity: TraineeActivity }>(`/activities/${id}/stop`);
    return data.activity;
  }

  async function pauseActivitySeries(id: string): Promise<TraineeActivity> {
    const { data } = await client.post<{ activity: TraineeActivity }>(`/activities/${id}/pause`);
    return data.activity;
  }

  async function resumeActivitySeries(id: string): Promise<TraineeActivity> {
    const { data } = await client.post<{ activity: TraineeActivity }>(`/activities/${id}/resume`);
    return data.activity;
  }

  async function markActivityDone(id: string, date: string, done: boolean): Promise<void> {
    await client.put(`/activities/${id}/done/${date}`, { done });
  }

  return {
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
  };
}

export type ActivitiesApi = ReturnType<typeof createActivitiesApi>;

/** The coach (dashboard + coach mode): a trainee's activity week, read-only. */
export function createCoachActivitiesApi(client: AxiosInstance) {
  async function getTraineeActivityWeek(traineeId: string, weekStart?: string): Promise<ActivityWeekResponse> {
    const { data } = await client.get<ActivityWeekResponse>(`/coach/trainees/${traineeId}/activities`, {
      params: weekStart ? { weekStart } : undefined,
    });
    return data;
  }
  return { getTraineeActivityWeek };
}
