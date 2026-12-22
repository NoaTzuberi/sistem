import axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type { RefreshResponse } from '@sistem/types';
import { isServerWaking } from './wakeRetry';

export interface ApiClientOptions {
  baseURL: string;
  getToken: () => string | null;
  /**
   * Called when a request that needed a session gets a 401 (expired/invalid token).
   * Each app decides what that means — a browser redirect, a router navigation,
   * or later a Capacitor-safe logout — so the package never touches `window`.
   */
  onUnauthorized: () => void;
  /**
   * The language on screen (Phase 15), sent as Accept-Language so the server's messages
   * come back in it.
   */
  getLanguage?: () => string;
  /**
   * "Remember me": the stored refresh token (null = not remembered). With it, a 401 first trades it for
   * a fresh session (POST /auth/refresh) and repeats the request once; only when that fails does
   * onUnauthorized run.
   */
  getRefreshToken?: () => string | null;
  /** Saves the session a refresh answered (the old refresh token is used up). */
  onRefreshed?: (session: RefreshResponse) => void;
}

// Endpoints where a 401 means "wrong credentials", not "your session expired" —
// they must never trigger onUnauthorized.
const PUBLIC_AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/refresh', '/auth/logout'];

type RetriableConfig = InternalAxiosRequestConfig & { sistemRetried?: boolean };
type RefreshOutcome = 'refreshed' | 'rejected' | 'unreachable';

export function createApiClient({ baseURL, getToken, onUnauthorized, getLanguage, getRefreshToken, onRefreshed }: ApiClientOptions): AxiosInstance {
  // Without a base URL axios sends '/auth/register' to the page's own origin (the Vite dev
  // server), which answers 404 — fail at startup with the real reason instead.
  if (typeof baseURL !== 'string' || !baseURL.trim()) {
    throw new Error('API base URL is missing: set VITE_API_URL in the app\'s .env (see .env.example).');
  }

  const client = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use((requestConfig) => {
    const token = getToken();
    if (token) {
      requestConfig.headers.Authorization = `Bearer ${token}`;
    }
    const language = getLanguage?.();
    if (language) {
      requestConfig.headers['Accept-Language'] = language;
    }
    return requestConfig;
  });

  // One refresh at a time: requests that fail together wait for the same one (the token is single use).
  // 'unreachable' = the server didn't answer (asleep, offline): the session is kept, only this request fails.
  let refreshing: Promise<RefreshOutcome> | null = null;
  function refreshOnce(): Promise<RefreshOutcome> {
    const refreshToken = getRefreshToken?.();
    if (!refreshToken) return Promise.resolve('rejected');
    refreshing ??= client
      .post<RefreshResponse>('/auth/refresh', { refreshToken })
      .then(({ data }): RefreshOutcome => {
        onRefreshed?.(data);
        return 'refreshed';
      })
      .catch((refreshError: unknown): RefreshOutcome => (isServerWaking(refreshError) ? 'unreachable' : 'rejected'))
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        const url = error.config?.url ?? '';
        const isPublicAuthCall = PUBLIC_AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
        const original = error.config as RetriableConfig | undefined;
        if (!isPublicAuthCall) {
          const outcome = original && !original.sistemRetried ? await refreshOnce() : 'rejected';
          if (outcome === 'refreshed' && original) {
            original.sistemRetried = true;
            return client.request(original);
          }
          // Signed out only when the server refused the refresh (or there is none) — never because it was asleep.
          if (outcome === 'rejected') onUnauthorized();
        }
      }
      return Promise.reject(error);
    },
  );

  return client;
}

/**
 * The API never answered — offline, wrong address, blocked by CORS, or a proxy in front of it (the Vite
 * dev proxy, a host's gateway) answering 5xx without the API's JSON (`code` / `message`). An error the
 * API itself sent, or a request the app cancelled, does not count.
 */
export function isNoConnectionError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.code === 'ERR_CANCELED') return false;
  if (!error.response) return true;
  const data: unknown = error.response.data;
  const fromApi = typeof data === 'object' && data !== null && ('code' in data || 'message' in data);
  return error.response.status >= 500 && !fromApi;
}

/** The field an error is about, when the server names one (e.g. a body measurement's id). */
export function extractErrorField(error: unknown): string | null {
  const field: unknown = axios.isAxiosError(error) ? error.response?.data?.field : undefined;
  return typeof field === 'string' ? field : null;
}

/**
 * The HTTP status and the server's error code, when the API answered. A 404 WITHOUT a code = no such
 * route (e.g. a server not yet deployed with it); the API's own "not found" answers always carry one.
 */
export function extractErrorStatus(error: unknown): { status: number; code: string | null } | null {
  if (!axios.isAxiosError(error) || !error.response) return null;
  const code: unknown = error.response.data?.code;
  return { status: error.response.status, code: typeof code === 'string' ? code : null };
}

/** The server's message (already in the language on screen), else `fallback` (e.g. no connection). */
export function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') {
    return error.response.data.message;
  }
  return fallback;
}
