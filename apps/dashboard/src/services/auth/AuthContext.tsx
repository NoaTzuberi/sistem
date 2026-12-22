import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthUser, LoginPayload } from '@sistem/types';
import { useUserLanguage } from '@sistem/shared';
import { extractErrorStatus } from '@sistem/api-client';
import { login as loginRequest, fetchCurrentUser, logoutSession, refreshSession } from './authService';
import { getToken, clearToken, getRefreshToken, saveSession } from './tokenStorage';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  /** A session the server already issued (the one-time set-password link signs her in). */
  signInWithToken: (token: string, user: AuthUser) => void;
  logout: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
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
  // Her saved language wins over the device's once she is signed in (Phase 15).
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
          // Remembered: every open renews the session and starts the 90 days again (one request).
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

  return <AuthContext.Provider value={{ user, isLoading, login, signInWithToken, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
