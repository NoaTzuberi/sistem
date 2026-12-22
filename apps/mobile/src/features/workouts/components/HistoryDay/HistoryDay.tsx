import { useCopy, useLanguage } from '@sistem/shared';
import { formatDayTitle, type HistoryEntry } from '../../data/historyDisplay';
import { ActivityLogRow } from '../ActivityLogRow/ActivityLogRow';
import { WorkoutLogRow } from '../WorkoutLogRow/WorkoutLogRow';
import { workoutCopy } from '../../copy';
import './HistoryDay.css';

interface HistoryDayProps {
  date: string;
  items: HistoryEntry[];
  timeZone: string;
}

/** A tapped calendar day, under the calendar: "יום ג׳, 22 בדצמ׳" and its items as cards — or a calm "rest day". */
export function HistoryDay({ date, items, timeZone }: HistoryDayProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  return (
    <section className="history-day" aria-labelledby="history-day-title" key={date}>
      <h3 className="history-day-title" id="history-day-title">
        {formatDayTitle(date, language)}
      </h3>
      {items.length === 0 ? (
        <p className="history-day-rest">{copy.history.restDay}</p>
      ) : (
        <ul className="history-day-list">
          {items.map((item) => (
            <li key={item.kind === 'log' ? item.log.id : `${item.occurrence.activityId}:${item.date}`}>
              {item.kind === 'log' ? <WorkoutLogRow item={item} timeZone={timeZone} /> : <ActivityLogRow item={item} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
