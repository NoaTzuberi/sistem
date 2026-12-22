import { useCopy, useI18n, useLanguage, weekdayName } from '@sistem/shared';
import { sharedCopy } from '@sistem/shared';
import type { StripDay } from '../../data/emptyWeek';
import { workoutCopy } from '../../copy';
import './WeekDotStrip.css';

interface WeekDotStripProps {
  days: StripDay[];
  activeDays: number;
}

/** א׳–ש׳ with a small dot each: today ringed, a day she finished something filled in its color. */
export function WeekDotStrip({ days, activeDays }: WeekDotStripProps) {
  const language = useLanguage();
  const { plural } = useI18n();
  const copy = useCopy(workoutCopy).emptyWeek;
  const shared = useCopy(sharedCopy).activities;
  return (
    <ol className="week-dot-strip" role="img" aria-label={activeDays > 0 ? plural(shared.activeDays, activeDays) : copy.stripNone}>
      {days.map((day) => (
        <li key={day.date} className="week-dot-day" data-today={day.isToday || undefined}>
          <span className="week-dot-name">{weekdayName(day.weekday, language, 'narrow')}</span>
          <span className="week-dot" data-activity-color={day.color ?? undefined} data-on={day.color ? '' : undefined} />
        </li>
      ))}
    </ol>
  );
}
