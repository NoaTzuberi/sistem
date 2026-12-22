import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getActiveLanguage, useUserLanguage } from '@sistem/shared';
import { extractErrorStatus } from '@sistem/api-client';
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
  isLoading: boolean;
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

// The refresh token is single use: two restores at once (React's dev double effect, two quick reloads)
// must share ONE refresh, or the second is refused and signs her out.
let restoring: { token: string; promise: Promise<AuthUser> } | null = null;
function restoreRememberedSession(refreshToken: string): Promise<AuthUser> {
  if (restoring?.token !== refreshToken) {
    const promise = refreshSession(refreshToken).then((session) => {
      saveSession(session.token, session.refreshToken);
      return session.user;
    });
    restoring = { token: refreshToken, promise };
  }
  return restoring.promise;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Her saved language (Settings) wins over the device's once she is signed in (Phase 15).
  useUserLanguage(user?.language);

  useEffect(() => {
    async function restoreSession() {
      const refreshToken = getRefreshToken();
      if (!getToken() && !refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        if (refreshToken) {
          // Remembered: every app open renews the session and starts the 90 days again (one request).
          setUser(await restoreRememberedSession(refreshToken));
        } else {
          setUser(await fetchCurrentUser());
        }
      } catch (error) {
        // Only a "no" from the server ends the session (and only if no other request renewed it meanwhile);
        // offline or a waking server keeps it for next time.
        if (extractErrorStatus(error)?.status === 401 && getRefreshToken() === refreshToken) clearToken();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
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
