/**
 * A control of the login design that has nothing behind it yet. They are built and stay
 * hidden until the feature exists — a control that does nothing is worse than none.
 */

/**
 * "Keep me signed in" (on since the Dec 22 quick wins): on = a refresh token in localStorage, 90 days from
 * the last use; off = the session token in sessionStorage only (services/auth/tokenStorage.ts).
 */
export const REMEMBER_ME_ENABLED = true;
