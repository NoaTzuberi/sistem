import { createCoachActivitiesApi } from '@sistem/api-client';
import { apiClient } from '../api/apiClient';

// A trainee's own activities (pilates, yoga … added by HER, Dec 22): read-only for the coach.
export const { getTraineeActivityWeek } = createCoachActivitiesApi(apiClient);
