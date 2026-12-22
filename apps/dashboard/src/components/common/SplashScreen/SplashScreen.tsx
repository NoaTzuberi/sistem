import { sharedCopy, useCopy, useSplashStage } from '@sistem/shared';
import type { SplashSession } from '@sistem/shared';
import { Logo } from '../Logo/Logo';
import './SplashScreen.css';

/**
 * Same component as apps/mobile (mirror it). THE full-screen loading state (the session check): the pink
 * stage, the breathing mark and a shimmer; after a while it says the server is waking up, much later it
 * offers a refresh. Looks the same as the inline splash in index.html, so the hand-over never flashes.
 */
interface SplashScreenProps {
  /** The auth guards pass the session check's state: it decides when to say "waking" and when to offer a refresh. */
  session?: SplashSession;
}

export function SplashScreen({ session }: SplashScreenProps = {}) {
  const copy = useCopy(sharedCopy);
  const stage = useSplashStage(session);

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
