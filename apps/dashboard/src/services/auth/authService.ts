import { createAuthApi } from '@sistem/api-client';
import { apiClient } from '../api/apiClient';

export const { login, refreshSession, logoutSession, fetchCurrentUser, updatePreferences, setPassword, requestPasswordReset, resetPassword, checkResetToken, deleteAccount } =
  createAuthApi(apiClient);
