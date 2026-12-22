import { useCopy } from '@sistem/shared';
import { LINE_ICONS } from '../../../activities/data/activityIcons';
import { LineIcon } from '../../../activities/components/ActivityIcon/ActivityIcon';
import type { StripDay } from '../../data/emptyWeek';
import { workoutCopy } from '../../copy';
import { WeekDotStrip } from '../WeekDotStrip/WeekDotStrip';
import './EmptyWeekHero.css';

interface EmptyWeekHeroProps {
  /** Her state's line ("<coach> בונה לך תוכנית. בינתיים אפשר:" …). */
  line: string;
  days: StripDay[];
  activeDays: number;
}

/** No plan this week: a white card — the icon tile, "השבוע עוד לא נבנה", her state's line and the week's dots. */
export function EmptyWeekHero({ line, days, activeDays }: EmptyWeekHeroProps) {
  const copy = useCopy(workoutCopy).emptyWeek;
  return (
    <section className="empty-week-hero" aria-labelledby="empty-week-title">
      <span className="empty-week-hero-icon" aria-hidden="true">
        <LineIcon size={26}>{LINE_ICONS.calendarSparkle}</LineIcon>
      </span>
      <h2 className="empty-week-hero-title display-title" id="empty-week-title">
        {copy.title}
      </h2>
      <p className="empty-week-hero-line">{line}</p>
      <WeekDotStrip days={days} activeDays={activeDays} />
    </section>
  );
}
