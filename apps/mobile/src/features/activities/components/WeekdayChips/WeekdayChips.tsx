import type { Weekday } from '@sistem/types';
import { useLanguage, weekdayName } from '@sistem/shared';
import './WeekdayChips.css';

const DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

interface WeekdayChipsProps {
  value: readonly Weekday[];
  onToggle: (day: Weekday) => void;
  labelledBy: string;
  invalid?: boolean;
}

/** Sunday → Saturday as round chips (א׳–ש׳ in Hebrew); any number can be on. */
export function WeekdayChips({ value, onToggle, labelledBy, invalid }: WeekdayChipsProps) {
  const language = useLanguage();
  return (
    <div className="weekday-chips" role="group" aria-labelledby={labelledBy} aria-invalid={invalid || undefined}>
      {DAYS.map((day) => (
        <button
          key={day}
          type="button"
          className="weekday-chip"
          aria-pressed={value.includes(day)}
          aria-label={weekdayName(day, language, 'long')}
          onClick={() => onToggle(day)}
        >
          {weekdayName(day, language, 'narrow')}
        </button>
      ))}
    </div>
  );
}
