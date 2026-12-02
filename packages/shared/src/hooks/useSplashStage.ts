import { useEffect, useState } from 'react';

/** When the splash says more: a slow answer (a sleeping Render server takes ~30–50 s to wake), then a timeout. */
export const SPLASH_TIMING = { slowAfterMs: 6_000, failedAfterMs: 30_000 } as const;

export type SplashStage = 'waiting' | 'slow' | 'failed';

/** The branded loading screen's stage, counted from the moment it appeared. */
export function useSplashStage(): SplashStage {
  const [stage, setStage] = useState<SplashStage>('waiting');

  useEffect(() => {
    const slow = window.setTimeout(() => setStage('slow'), SPLASH_TIMING.slowAfterMs);
    const failed = window.setTimeout(() => setStage('failed'), SPLASH_TIMING.failedAfterMs);
    return () => {
      window.clearTimeout(slow);
      window.clearTimeout(failed);
    };
  }, []);

  return stage;
}
