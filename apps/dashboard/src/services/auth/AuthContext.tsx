import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthUser, LoginPayload } from '@sistem/types';
import { useUserLanguage } from '@sistem/shared';
import { WAKE_RETRY, restoreStoredSession } from '@sistem/api-client';
import { login as loginRequest, fetchCurrentUser, logoutSession, refreshSession } from './authService';
import { getToken, clearToken, getRefreshToken, saveSession } from './tokenStorage';

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the stored session is checked — also while the server wakes up (see `connection`). */
  isLoading: boolean;
  connection: AuthConnection;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  /** A session the server already issued (the one-time set-password link signs her in). */
  signInWithToken: (token: string, user: AuthUser) => void;
  logout: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
}

/** While the stored session is checked at app start: 'waking' = the server hasn't answered yet (retrying), 'asleep' = it
 * still hadn't after WAKE_RETRY.budgetMs — the session is kept and the splash offers a refresh. */
export type AuthConnection = 'ok' | 'waking' | 'asleep';

// A request that hangs (a cold Render server can hold it open) is not interrupted — the refresh token is single use —
// but the splash stops waiting for it a little after the retry budget.
const ASLEEP_AFTER_MS = WAKE_RETRY.budgetMs + 2_000;

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connection, setConnection] = useState<AuthConnection>('ok');
  // Her saved language wins over the device's once she is signed in (Phase 15).
  useUserLanguage(user?.language);

  useEffect(() => {
    let cancelled = false;
    // Nothing stored = nothing to wait for. Otherwise a request still hanging after the budget counts as asleep.
    const asleepTimer = window.setTimeout(() => {
      if (!cancelled) setConnection('asleep');
    }, ASLEEP_AFTER_MS);

    restoreStoredSession(
      { getToken, getRefreshToken, saveSession, clearToken, refreshSession, fetchCurrentUser },
      { onWaking: () => !cancelled && setConnection('waking') },
    ).then((result) => {
      if (cancelled) return;
      window.clearTimeout(asleepTimer);
      if (result.kind === 'asleep') {
        // Kept: a refresh (or the next open) tries again with the same session.
        setConnection('asleep');
        return;
      }
      setUser(result.kind === 'signed_in' ? result.user : null);
      setConnection('ok');
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(asleepTimer);
    };
  }, []);

  async function login(payload: LoginPayload) {
    const { token, refreshToken, user: loggedInUser } = await loginRequest(payload);
    saveSession(token, refreshToken);
    setUser(loggedInUser);
    return loggedInUser;
  }

  function signInWithToken(token: string, signedIn: AuthUser) {
    saveSession(token);
    setUser(signedIn);
  }

  function logout() {
    const refreshToken = getRefreshToken();
    if (refreshToken) void logoutSession(refreshToken);
    clearToken();
    setUser(null);
  }

  function updateUser(patch: Partial<AuthUser>) {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }

  return <AuthContext.Provider value={{ user, isLoading, connection, login, signInWithToken, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
