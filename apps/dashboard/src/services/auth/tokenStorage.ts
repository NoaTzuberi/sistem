// Separate keys from the mobile app so a coach can be signed in to both on one machine. Mirror of apps/mobile.
//
// "Remember me" on: the access token + the refresh token in localStorage (kept across app restarts; the
// refresh token is rotated on every use and ends 90 days after the last one, on logout or a password
// reset). Off: the access token in sessionStorage only — gone when the app / tab closes.
// localStorage (not an httpOnly cookie) because the Capacitor app and the API live on different origins,
// where WebViews block third-party cookies; Phase 5b can move these two values to native secure storage.
const TOKEN_KEY = 'sistem_dashboard_auth_token';
const REFRESH_KEY = 'sistem_dashboard_auth_refresh';

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string | null): void {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // Storage blocked (private mode): the session lives in memory until the next reload.
  }
}

const local = () => window.localStorage;
const session = () => window.sessionStorage;

export function getToken(): string | null {
  return read(session, TOKEN_KEY) ?? read(local, TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return read(local, REFRESH_KEY);
}

/** After login / sign-up / a refresh. A refresh token = remembered (localStorage); none = this session only. */
export function saveSession(token: string, refreshToken?: string | null): void {
  if (refreshToken) {
    write(session, TOKEN_KEY, null);
    write(local, TOKEN_KEY, token);
    write(local, REFRESH_KEY, refreshToken);
    return;
  }
  // A remembered device keeps being remembered when only the access token changes (a password reset).
  if (getRefreshToken()) {
    write(local, TOKEN_KEY, token);
    return;
  }
  write(local, TOKEN_KEY, null);
  write(session, TOKEN_KEY, token);
}

/** Kept for callers that only replace the access token. */
export function setToken(token: string): void {
  saveSession(token);
}

export function clearToken(): void {
  write(local, TOKEN_KEY, null);
  write(local, REFRESH_KEY, null);
  write(session, TOKEN_KEY, null);
}
