import { activityName, fill, useCopy, useLanguage } from '@sistem/shared';
import { activitiesCopy } from '../../../activities/copy';
import { ActivityIcon } from '../../../activities/components/ActivityIcon/ActivityIcon';
import { formatDayTitle, minutesOf, type HistoryActivity } from '../../data/historyDisplay';
import { nameScript } from '../../data/weekPlanDisplay';
import { workoutCopy } from '../../copy';
import '../WorkoutLogRow/WorkoutLogRow.css';
import './ActivityLogRow.css';

/**
 * One of her own workouts she marked done, in the log's card style (WorkoutLogRow): a 40px tile with its type's icon
 * in its color, the name, day · time, an "external" tag and its minutes. No log screen to open — a plain card.
 */
export function ActivityLogRow({ item }: { item: HistoryActivity }) {
  const copy = useCopy(workoutCopy);
  const activityText = useCopy(activitiesCopy);
  const language = useLanguage();
  const { occurrence } = item;
  const name = activityName(occurrence, language);
  return (
    <div className="workout-log-row activity-log-row" data-activity-color={item.color}>
      <span className="workout-log-row-tile activity-log-row-tile" aria-hidden="true">
        <ActivityIcon type={occurrence.type} size={20} />
      </span>
      <span className="workout-log-row-main">
        <span className="workout-log-row-name">
          <bdi className="display-name" {...nameScript(name)}>
            {name}
          </bdi>
        </span>
        <span className="workout-log-row-meta">
          <span>
            {formatDayTitle(occurrence.date, language)}
            {occurrence.time && (
              <>
                {' · '}
                <bdi dir="ltr">{occurrence.time}</bdi>
              </>
            )}
          </span>
          <span className="workout-log-row-tag activity-log-row-tag">{activityText.externalChip}</span>
        </span>
      </span>
      {item.durationSec > 0 && (
        <span className="workout-log-row-end">
          <span className="workout-log-row-minutes" aria-label={fill(copy.history.minutesCount, { count: minutesOf(item.durationSec) })}>
            <span className="workout-log-row-minutes-value">{minutesOf(item.durationSec)}</span>
            <span className="workout-log-row-minutes-unit">{copy.history.minutesUnit}</span>
          </span>
        </span>
      )}
    </div>
  );
}
