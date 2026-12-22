import axios from 'axios';

// A sleeping Render server takes ~30–50 s to wake. Until it answers, the proxy in front of it gives no answer, a
// 502 / 503 / 504, or a timeout — none of those say anything about her session. Only the API itself saying
// "no" (401) ends a session; everything else is retried with backoff for up to a minute.

export const WAKE_RETRY = {
  /** Total time spent retrying before the splash offers a refresh. */
  budgetMs: 60_000,
  firstDelayMs: 1_000,
  maxDelayMs: 8_000,
} as const;

/** The API said this session (access token or refresh token) is no good: the ONLY reason to sign her out. */
export function isSessionRejected(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

/**
 * Worth trying again: no answer at all (offline, DNS, CORS while the proxy is down, a timeout), a 5xx, or a
 * 408 / 429 from a proxy. A 4xx from the API itself (other than those) would only repeat.
 */
export function isServerWaking(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (error.code === 'ERR_CANCELED') return false;
  const status = error.response?.status;
  if (status === undefined) return true;
  return status >= 500 || status === 408 || status === 429;
}

/** 1 s, 2 s, 4 s, 8 s, 8 s … */
export function wakeDelayMs(attempt: number): number {
  return Math.min(WAKE_RETRY.maxDelayMs, WAKE_RETRY.firstDelayMs * 2 ** attempt);
}

export interface WakeRetryOptions {
  /** Called once, on the first failure that will be retried (the splash says "waking the server"). */
  onWaking?: () => void;
  budgetMs?: number;
  /** Overridable in tests. */
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

/** Thrown when the server still hadn't answered after the whole budget. Carries the last error. */
export class ServerAsleepError extends Error {
  readonly lastError: unknown;

  constructor(lastError: unknown) {
    super('The server did not answer in time.');
    this.name = 'ServerAsleepError';
    this.lastError = lastError;
  }
}

/**
 * Runs `attempt` until it succeeds, the API rejects it (thrown as is — a 401 among them), or the budget runs
 * out (ServerAsleepError). Only "waking" failures (isServerWaking) are retried.
 */
export async function retryWhileWaking<T>(attempt: () => Promise<T>, options: WakeRetryOptions = {}): Promise<T> {
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? Date.now;
  const budgetMs = options.budgetMs ?? WAKE_RETRY.budgetMs;
  const startedAt = now();

  for (let tries = 0; ; tries += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (!isServerWaking(error)) throw error;
      const left = budgetMs - (now() - startedAt);
      if (left <= 0) throw new ServerAsleepError(error);
      if (tries === 0) options.onWaking?.();
      await sleep(Math.min(wakeDelayMs(tries), left));
    }
  }
}
