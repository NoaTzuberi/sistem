import { extractErrorMessage, extractErrorStatus, isNoConnectionError } from '@sistem/api-client';
import type { AiRecommendation } from '@sistem/types';
import type { CopyShape } from '@sistem/shared';
import type { he } from '../copy/he';

type TrainingCopy = CopyShape<typeof he>['training'];

/** The provider could not answer (server: features/ai AiErrorCode): off, out of quota, overloaded, refused. */
const PROVIDER_CODES = new Set(['not_configured', 'rate_limited', 'quota_exhausted', 'unavailable', 'declined', 'bad_request', 'auth', 'network']);
/** The draft ran too long (server: a provider timeout or a run past staleAfterMs), or the server restarted under it. */
const TIMEOUT_CODES = new Set(['timeout', 'interrupted']);

/**
 * THE line for a failed draft: provider trouble → "not available right now" (start from scratch or duplicate),
 * too long → "try again", else the server's own reason (e.g. too few exercises fit her equipment).
 */
export function describeAiFailure(error: AiRecommendation['error'], copy: TrainingCopy): string | null {
  if (!error) return null;
  if (PROVIDER_CODES.has(error.code)) return copy.unavailable;
  if (TIMEOUT_CODES.has(error.code)) return copy.timedOut;
  return `${copy.failedPrefix} ${error.message}`;
}

/** The line when starting a draft fails: 503 = AI off on this server; else the server's message. */
export function describeAiStartError(error: unknown, copy: TrainingCopy, noConnection: string): string {
  if (isNoConnectionError(error)) return noConnection;
  if (extractErrorStatus(error)?.status === 503) return copy.unavailable;
  return extractErrorMessage(error, copy.loadError) || copy.loadError;
}
