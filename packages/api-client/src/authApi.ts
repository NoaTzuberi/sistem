import type { AxiosInstance } from 'axios';
import type {
  AuthResponse,
  AuthUser,
  AvatarLinkResponse,
  AvatarResponse,
  DeleteAccountPayload,
  LoginPayload,
  PrivatePhoto,
  RefreshResponse,
  RegisterPayload,
  UpdatePhonePayload,
  UpdatePreferencesPayload,
} from '@sistem/types';
import axios from 'axios';
import { extractErrorMessage, isNoConnectionError } from './createApiClient';

/** An auth call's error with the server's code (e.g. 'reset_token_invalid'), when it sent one. */
export class AuthApiError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

/** AuthApiError.code when the server never answered (pages show "no connection to the server"). */
export const NO_CONNECTION_CODE = 'no_connection';

/** A register / login error where the server never answered. */
export function isAuthNoConnection(error: unknown): boolean {
  return error instanceof AuthApiError && error.code === NO_CONNECTION_CODE;
}

/** The server's stable code of a register / login error (e.g. 'email_taken', 'too_many_requests'), or NO_CONNECTION_CODE. */
export function authErrorCode(error: unknown): string | undefined {
  return error instanceof AuthApiError ? error.code : undefined;
}

function toAuthApiError(error: unknown): AuthApiError {
  if (isNoConnectionError(error)) return new AuthApiError('', NO_CONNECTION_CODE);
  const code = axios.isAxiosError(error) ? error.response?.data?.code : undefined;
  return new AuthApiError(extractErrorMessage(error, ''), typeof code === 'string' ? code : undefined);
}

// Auth calls shared by the mobile app and the coach dashboard. Errors are rethrown as an Error with
// the server's message (in the language on screen), so pages can show it directly; when the server
// never answered the message is '' — register / login then carry code NO_CONNECTION_CODE.
export function createAuthApi(client: AxiosInstance) {
  async function register(payload: RegisterPayload): Promise<AuthResponse> {
    try {
      const { data } = await client.post<AuthResponse>('/auth/register', payload);
      return data;
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  async function login(payload: LoginPayload): Promise<AuthResponse> {
    try {
      const { data } = await client.post<AuthResponse>('/auth/login', payload);
      return data;
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  /** "Remember me": a refresh token → a fresh session + the next refresh token. Throws when it no longer works. */
  async function refreshSession(refreshToken: string): Promise<RefreshResponse> {
    const { data } = await client.post<RefreshResponse>('/auth/refresh', { refreshToken });
    return data;
  }

  /** Ends this device's remembered session on the server. Never throws: logout always completes locally. */
  async function logoutSession(refreshToken: string): Promise<void> {
    try {
      await client.post('/auth/logout', { refreshToken });
    } catch {
      // Offline or already gone: the token expires on its own.
    }
  }

  async function fetchCurrentUser(): Promise<AuthUser> {
    const { data } = await client.get<{ user: AuthUser }>('/auth/me');
    return data.user;
  }

  /** `app: 'dashboard'` = the coach dashboard's flow (coach / admin accounts get a dashboard link). */
  async function requestPasswordReset(email: string, app?: 'dashboard'): Promise<string> {
    try {
      const { data } = await client.post<{ message: string }>('/auth/forgot-password', app ? { email, app } : { email });
      return data.message;
    } catch (error) {
      throw new Error(extractErrorMessage(error, ''));
    }
  }

  /** Sets the new password; every other session is signed out and this device gets a fresh one. */
  async function resetPassword(token: string, password: string, confirmPassword?: string): Promise<AuthResponse & { message: string }> {
    try {
      const { data } = await client.post<AuthResponse & { message: string }>('/auth/reset-password', { token, password, confirmPassword });
      return data;
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  /**
   * Deletes HER OWN account for good (the server reads the id from the token). Errors keep the
   * server's code (e.g. 'account_coach_has_trainees', 'account_password_wrong').
   */
  async function deleteAccount(payload: DeleteAccountPayload): Promise<void> {
    try {
      await client.delete('/account', { data: payload });
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  /** Whether a reset link still works (unused, not expired) — before she types a new password. */
  async function checkResetToken(token: string): Promise<boolean> {
    const { data } = await client.post<{ valid: boolean }>('/auth/reset-password/check', { token });
    return data.valid;
  }

  /** The admin's one-time link (coach accounts): sets the password and signs her in. */
  async function setPassword(token: string, password: string): Promise<AuthResponse> {
    try {
      const { data } = await client.post<AuthResponse>('/auth/set-password', { token, password });
      return data;
    } catch (error) {
      throw new Error(extractErrorMessage(error, ''));
    }
  }

  /** Her display units and / or UI language (Settings, both apps); answers the updated user. */
  async function updatePreferences(payload: UpdatePreferencesPayload): Promise<AuthUser> {
    const { data } = await client.patch<{ user: AuthUser }>('/users/preferences', payload);
    return data.user;
  }

  /** Her optional phone (Settings); '' / null clears it. Answers the updated user (phone in E.164). */
  async function updatePhone(phone: string | null): Promise<AuthUser> {
    const payload: UpdatePhonePayload = { phone };
    const { data } = await client.patch<{ user: AuthUser }>('/users/me/phone', payload);
    return data.user;
  }

  /** Her profile photo: a cropped JPEG as the raw body. Answers the updated user (avatar = signed link). */
  async function uploadAvatar(photo: Blob): Promise<AuthUser> {
    const { data } = await client.put<AvatarResponse>('/users/me/avatar', photo, {
      headers: { 'Content-Type': photo.type || 'image/jpeg' },
    });
    return data.user;
  }

  async function removeAvatar(): Promise<AuthUser> {
    const { data } = await client.delete<AvatarResponse>('/users/me/avatar');
    return data.user;
  }

  /** A fresh signed link, once the one she has expired. */
  async function fetchAvatar(): Promise<PrivatePhoto | null> {
    const { data } = await client.get<AvatarLinkResponse>('/users/me/avatar');
    return data.avatar;
  }

  return {
    register,
    login,
    refreshSession,
    logoutSession,
    fetchCurrentUser,
    requestPasswordReset,
    setPassword,
    resetPassword,
    checkResetToken,
    deleteAccount,
    updatePreferences,
    updatePhone,
    uploadAvatar,
    removeAvatar,
    fetchAvatar,
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
