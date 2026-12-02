import { extractErrorMessage, extractErrorStatus, isNoConnectionError } from '@sistem/api-client';
import type { CopyShape } from '@sistem/shared';
import type { he } from '../copy/he';

type AdminCopy = CopyShape<typeof he>;

/**
 * THE admin page's error words, for every call on it: no connection, a session that ended, an account
 * without the admin role, a server not yet deployed with the route (a 404 without the API's code), else
 * the server's own message (e.g. "email taken"), and `fallback` only when nothing is known.
 */
export function adminErrorText(error: unknown, copy: AdminCopy, fallback: string = copy.actionError): string {
  if (isNoConnectionError(error)) return copy.errors.noConnection;
  const answer = extractErrorStatus(error);
  if (answer?.status === 401) return copy.errors.signInAgain;
  if (answer?.status === 403) return copy.errors.noAdmin;
  if (answer?.status === 404 && !answer.code) return copy.errors.notDeployed;
  return extractErrorMessage(error, fallback) || fallback;
}
