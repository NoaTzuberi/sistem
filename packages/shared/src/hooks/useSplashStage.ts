import { useEffect, useState } from 'react';

/** When the splash says more: a slow answer (a sleeping Render server takes ~30–50 s to wake), then a timeout. */
export const SPLASH_TIMING = { slowAfterMs: 6_000, failedAfterMs: 30_000 } as const;

export type SplashStage = 'waiting' | 'slow' | 'failed';

/**
 * The app-start session check (both AuthContexts): 'waking' = the server hasn't answered yet and is being retried,
 * 'asleep' = it still hadn't after the retry budget (the session is kept).
 */
export type SplashSession = 'ok' | 'waking' | 'asleep';

/**
 * The branded loading screen's stage, counted from the moment it appeared. With `session` (the auth guards) the
 * session check decides: waking → "waking the server", asleep → the refresh state; its own timer never gives up
 * first (the auth retries run for up to a minute).
 */
export function useSplashStage(session?: SplashSession): SplashStage {
  const [timed, setTimed] = useState<SplashStage>('waiting');

  useEffect(() => {
    const slow = window.setTimeout(() => setTimed('slow'), SPLASH_TIMING.slowAfterMs);
    const failed = window.setTimeout(() => setTimed('failed'), SPLASH_TIMING.failedAfterMs);
    return () => {
      window.clearTimeout(slow);
      window.clearTimeout(failed);
    };
  }, []);

  if (session === undefined) return timed;
  if (session === 'asleep') return 'failed';
  if (session === 'waking') return 'slow';
  return timed === 'failed' ? 'slow' : timed;
}
