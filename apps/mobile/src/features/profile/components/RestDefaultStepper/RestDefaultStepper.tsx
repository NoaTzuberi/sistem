import { fill, useCopy } from '@sistem/shared';
import { IconMinus, IconPlus } from '@tabler/icons-react';
import { formatClock } from '../../../workouts/data/workoutDisplay';
import { REST_ADJUST_SEC } from '../../../workouts/data/sessionConfig';
import { profileCopy } from '../../copy';
import './RestDefaultStepper.css';

interface RestDefaultStepperProps {
  seconds: number;
  canLower: boolean;
  canRaise: boolean;
  onStep: (direction: 1 | -1) => void;
  labelledBy: string;
}

/** − 0:45 + (15″ steps, 15″ – 5′): her default rest in Settings. */
export function RestDefaultStepper({ seconds, canLower, canRaise, onStep, labelledBy }: RestDefaultStepperProps) {
  const copy = useCopy(profileCopy);
  return (
    <div className="st-rest" role="group" aria-labelledby={labelledBy}>
      <button
        type="button"
        className="st-rest-button"
        aria-label={fill(copy.restDefaultLess, { sec: REST_ADJUST_SEC })}
        disabled={!canLower}
        onClick={() => onStep(-1)}
      >
        <IconMinus size={16} aria-hidden="true" />
      </button>
      <output className="st-rest-value" dir="ltr" aria-live="polite">
        {formatClock(seconds)}
      </output>
      <button
        type="button"
        className="st-rest-button"
        aria-label={fill(copy.restDefaultMore, { sec: REST_ADJUST_SEC })}
        disabled={!canRaise}
        onClick={() => onStep(1)}
      >
        <IconPlus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
