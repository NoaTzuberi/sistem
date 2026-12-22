import { useCopy } from '@sistem/shared';
import { useLocation, useNavigate } from 'react-router-dom';
import { IconChevronLeft } from '@tabler/icons-react';
import { ROUTES } from '../../../../app/config/routes';
import { workoutCopy } from '../../copy';
import './BackButton.css';

// React Router gives the first entry of a session the key 'default'.
const FIRST_ENTRY_KEY = 'default';

/** Back to where the trainee came from (Home or Workouts); Workouts when opened directly. */
interface BackButtonProps {
  /** 'disc' = the round white button of the direction-B screens (on the soft page surface); 'stage' = white 20% on the pink stage. */
  variant?: 'plain' | 'disc' | 'stage';
}

export function BackButton({ variant = 'plain' }: BackButtonProps = {}) {
  const copy = useCopy(workoutCopy);
  const navigate = useNavigate();
  const location = useLocation();

  function goBack() {
    if (location.key === FIRST_ENTRY_KEY) navigate(ROUTES.WORKOUTS, { replace: true });
    else navigate(-1);
  }

  return (
    <button
      className={variant === 'plain' ? 'back-button' : `back-button back-button-disc${variant === 'stage' ? ' back-button-stage' : ''}`}
      type="button"
      onClick={goBack}
      aria-label={copy.list.back}
    >
      {variant !== 'plain' ? (
        <span className="back-button-face" aria-hidden="true">
          <IconChevronLeft className="flip-rtl" size={20} />
        </span>
      ) : (
        <IconChevronLeft className="flip-rtl" size={24} aria-hidden="true" />
      )}
    </button>
  );
}
