import type { AuthUser, RefreshResponse } from '@sistem/types';
import { ServerAsleepError, isSessionRejected, retryWhileWaking } from './wakeRetry';
import type { WakeRetryOptions } from './wakeRetry';

// THE app-start session check of both apps (mobile + dashboard AuthContext). A stored session is kept while
// the server sleeps: it is retried with backoff (wakeRetry.ts) and dropped only when the API answers 401.

export interface SessionRestoreDeps {
  getToken: () => string | null;
  getRefreshToken: () => string | null;
  saveSession: (token: string, refreshToken?: string | null) => void;
  clearToken: () => void;
  refreshSession: (refreshToken: string) => Promise<RefreshResponse>;
  fetchCurrentUser: () => Promise<AuthUser>;
}

export type SessionRestoreResult =
  /** Nothing stored: the sign-in screen. */
  | { kind: 'none' }
  | { kind: 'signed_in'; user: AuthUser }
  /** The API refused the stored session (401): it was cleared. */
  | { kind: 'rejected' }
  /** The server never answered within the budget: the session is KEPT, the splash offers a refresh. */
  | { kind: 'asleep' };

// The refresh token is single use: two restores at once (React's dev double effect, two quick reloads) must share
// ONE refresh, or the second is refused and signs her out. A failed try is forgotten so the next retry really retries.
let inFlight: { token: string; promise: Promise<AuthUser> } | null = null;

function refreshShared(deps: SessionRestoreDeps, refreshToken: string): Promise<AuthUser> {
  if (inFlight?.token !== refreshToken) {
    const promise = deps.refreshSession(refreshToken).then((session) => {
      deps.saveSession(session.token, session.refreshToken);
      return session.user;
    });
    inFlight = { token: refreshToken, promise };
    promise.catch(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });
  }
  return inFlight.promise;
}

export async function restoreStoredSession(deps: SessionRestoreDeps, retry: WakeRetryOptions = {}): Promise<SessionRestoreResult> {
  const refreshToken = deps.getRefreshToken();
  if (!deps.getToken() && !refreshToken) return { kind: 'none' };

  try {
    // Remembered: every open renews the session and starts the 90 days again (one request).
    const user = await retryWhileWaking(() => (refreshToken ? refreshShared(deps, refreshToken) : deps.fetchCurrentUser()), retry);
    return { kind: 'signed_in', user };
  } catch (error) {
    if (error instanceof ServerAsleepError) return { kind: 'asleep' };
    // Only a "no" from the API ends the session — and only if no other request renewed it meanwhile.
    if (isSessionRejected(error)) {
      if (deps.getRefreshToken() === refreshToken) deps.clearToken();
      return { kind: 'rejected' };
    }
    // Any other answer (a 4xx we don't expect): keep what is stored, show sign-in for now.
    return { kind: 'none' };
  }
}

/** Tests only. */
export function resetSessionRestoreForTests(): void {
  inFlight = null;
}
