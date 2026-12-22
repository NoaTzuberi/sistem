import type { ActivityOccurrence } from '@sistem/types';
import { IconCheck, IconRepeat } from '@tabler/icons-react';
import { activityName, activityTimeLine, sharedCopy, useCopy, useLanguage, weekdayName } from '@sistem/shared';
import { weekdayOf } from '../../data/activityForm';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import { ActivityIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityTile.css';

interface ActivityTileProps {
  occurrence: ActivityOccurrence;
  /** Coach views: no tap target. */
  onOpen?: () => void;
}

/**
 * One day of her own activity, the size of a workout ticket (Dec 22): soft purple, dashed border, its icon, an
 * "external" chip (+ repeat for a series), the name in Karantina, the day · time · duration. Done = a cherry check.
 */
export function ActivityTile({ occurrence, onOpen }: ActivityTileProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const name = activityName(occurrence, language);
  const timeLine = activityTimeLine(occurrence, language);
  const shared = useCopy(sharedCopy);
  const day = weekdayName(weekdayOf(occurrence.date), language, 'short');
  const content = (
    <>
      <span className="activity-tile-top">
        <span className="activity-tile-icon">
          <ActivityIcon type={occurrence.type} size={18} />
        </span>
        <span className="activity-tile-chip">
          {copy.externalChip}
          {occurrence.recurring && <IconRepeat size={12} stroke={2.4} aria-label={copy.recurringAria} />}
        </span>
      </span>
      <span className="activity-tile-name">
        <bdi className="display-name" {...nameScript(name)}>
          {name}
        </bdi>
      </span>
      <span className="activity-tile-meta">
        {day}
        {timeLine && (
          <>
            {' · '}
            <bdi dir="ltr" className="activity-tile-num">
              {timeLine}
            </bdi>
          </>
        )}
      </span>
      {occurrence.done && (
        <span className="activity-tile-done">
          <IconCheck size={14} stroke={3} aria-hidden="true" />
          {shared.activities.doneLabel}
        </span>
      )}
    </>
  );

  const className = `activity-tile${occurrence.done ? ' activity-tile-done-state' : ''}`;
  return onOpen ? (
    <button type="button" className={className} onClick={onOpen}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
