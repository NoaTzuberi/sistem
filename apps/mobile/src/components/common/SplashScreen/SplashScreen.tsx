import { sharedCopy, useCopy, useSplashStage } from '@sistem/shared';
import type { SplashSession } from '@sistem/shared';
import { Logo } from '../Logo/Logo';
import { useDocumentSurface } from '../../../hooks/useDocumentSurface';
import './SplashScreen.css';

/**
 * THE full-screen loading state (the session check, a whole screen's first load): the pink stage, the
 * breathing mark and a shimmer. After a while it says the server is waking up; much later it offers a
 * refresh. Looks the same as the inline splash in index.html, so the hand-over never flashes.
 * Small loaders inside a screen stay StateMessage / Spinner.
 */
interface SplashScreenProps {
  /** The auth guards pass the session check's state: it decides when to say "waking" and when to offer a refresh. */
  session?: SplashSession;
}

export function SplashScreen({ session }: SplashScreenProps = {}) {
  const copy = useCopy(sharedCopy);
  const stage = useSplashStage(session);
  useDocumentSurface('stage');

  return (
    <div className="splash-screen" role="status" aria-label={stage === 'waiting' ? copy.common.loading : undefined}>
      <Logo variant="mark" className="splash-mark" aria-hidden="true" />
      {stage !== 'failed' && <span className="splash-bar" aria-hidden="true" />}
      {stage === 'slow' && <p className="splash-text">{copy.splash.slow}</p>}
      {stage === 'failed' && (
        <>
          <p className="splash-text">{copy.splash.failed}</p>
          <button type="button" className="splash-refresh" onClick={() => window.location.reload()}>
            {copy.splash.refresh}
          </button>
        </>
      )}
    </div>
  );
}
