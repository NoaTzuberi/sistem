import { fill, useCopy, useI18n } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
import { durationChips } from '../../data/activityForm';
import './DurationChips.css';

interface DurationChipsProps {
  /** Typed minutes or ''. */
  value: string;
  onToggle: (minutes: number) => void;
  labelledBy: string;
}

/** 30′ 45′ 60′ 90′ in one row (a saved other length shows too); the chosen one takes the type's color. */
export function DurationChips({ value, onToggle, labelledBy }: DurationChipsProps) {
  const copy = useCopy(activitiesCopy);
  const { plural } = useI18n();
  return (
    <div className="duration-chips" role="group" aria-labelledby={labelledBy}>
      {durationChips(value).map((minutes) => (
        <button
          key={minutes}
          type="button"
          className="duration-chip"
          aria-pressed={value === String(minutes)}
          aria-label={plural(copy.durationAria, minutes)}
          onClick={() => onToggle(minutes)}
        >
          <bdi dir="ltr">{fill(copy.durationChip, { count: minutes })}</bdi>
        </button>
      ))}
    </div>
  );
}
