import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getActiveLanguage, useUserLanguage } from '@sistem/shared';
import { WAKE_RETRY, restoreStoredSession } from '@sistem/api-client';
import {
  login as loginRequest,
  register as registerRequest,
  fetchCurrentUser,
  refreshSession,
  logoutSession,
} from './authService';
import type { AuthUser } from './authService';
import { getToken, clearToken, getRefreshToken, saveSession } from './tokenStorage';
import { clearPendingInvite, getPendingInvite } from '../invites/pendingInvite';

interface LoginPayload {
  email: string;
  password: string;
  /** "זכור אותי" (on by default): stay signed in for 90 days from the last use. */
  remember: boolean;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResult {
  /** The code that went with the sign-up, if any. */
  inviteCode: string | null;
  /** Set when that code could not be used — the account exists anyway. */
  inviteError: string | null;
  /** Her new account (its appState decides the next screen). */
  user: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  /** True until the stored session is checked — also while the server wakes up (see `connection`). */
  isLoading: boolean;
  connection: AuthConnection;
  login: (payload: LoginPayload) => Promise<void>;
  /** Sign-up; an invite code she opened before is sent with it (see RegisterResult). */
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  /** A fresh user from the server (e.g. after joining a coach). */
  setUser: (user: AuthUser) => void;
  /** A session the server handed out elsewhere (her password reset signs her in fresh). */
  signInWithSession: (token: string, user: AuthUser) => void;
  logout: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
}

// Sent on sign-up so weeks are computed in the trainee's zone; the server falls back
// to its default (Asia/Jerusalem) if this is missing or unknown.
function getDeviceTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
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
  // Her saved language (Settings) wins over the device's once she is signed in (Phase 15).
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
  }

  async function register(payload: RegisterPayload): Promise<RegisterResult> {
    const inviteCode = getPendingInvite();
    const { token, refreshToken, user: registeredUser, inviteError } = await registerRequest({
      ...payload,
      timezone: getDeviceTimezone(),
      language: getActiveLanguage(),
      ...(inviteCode ? { inviteCode } : {}),
      // She just chose a password: the app remembers her (logout ends it).
      remember: true,
    });
    clearPendingInvite();
    saveSession(token, refreshToken);
    setUser(registeredUser);
    return { inviteCode, inviteError: inviteError?.message ?? null, user: registeredUser };
  }

  function signInWithSession(token: string, sessionUser: AuthUser) {
    saveSession(token);
    setUser(sessionUser);
  }

  function logout() {
    const refreshToken = getRefreshToken();
    if (refreshToken) void logoutSession(refreshToken);
    clearToken();
    setUser(null);
  }

  function updateUser(patch: Partial<AuthUser>) {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    connection,
    login,
    register,
    setUser,
    signInWithSession,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
