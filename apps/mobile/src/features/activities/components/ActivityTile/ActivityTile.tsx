import type { ActivityOccurrence } from '@sistem/types';
import { activityColor, activityName, activityTimeLine, sharedCopy, useCopy, useLanguage, weekdayName } from '@sistem/shared';
import { weekdayOf } from '../../data/activityForm';
import { LINE_ICONS } from '../../data/activityIcons';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import { ActivityBadge } from '../ActivityBadge/ActivityBadge';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityTile.css';

interface ActivityTileProps {
  occurrence: ActivityOccurrence;
  /** Her week: tap for its details. Coach views leave it out (read-only). */
  onOpen?: () => void;
  /** Coach mode: a last line "נוסף ע״י המתאמנת". */
  byTrainee?: boolean;
}

/**
 * One day of her own workout, the size of a workout ticket (docs/design/trainee-activities.html, screen 4): the
 * type's tint and dashed border in its color, its badge, an "external" chip (+ repeat for a series), the name in the
 * display face, the day · time · place (coach mode: + "added by the trainee"). Done = faded with a Cherry Rose check.
 */
export function ActivityTile({ occurrence, onOpen, byTrainee }: ActivityTileProps) {
  const copy = useCopy(activitiesCopy);
  const shared = useCopy(sharedCopy).activities;
  const language = useLanguage();
  const name = activityName(occurrence, language);
  const timeLine = activityTimeLine(occurrence, language);
  const day = weekdayName(weekdayOf(occurrence.date), language, 'short');
  const content = (
    <>
      <span className="activity-tile-top">
        <ActivityBadge type={occurrence.type} />
        <span className="activity-tile-chip">
          {occurrence.recurring && (
            <LineIcon size={12} className="activity-tile-repeat">
              {LINE_ICONS.repeat}
            </LineIcon>
          )}
          {copy.externalChip}
          {occurrence.recurring && <span className="activity-tile-hidden">{copy.recurringAria}</span>}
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
      {occurrence.place && (
        <bdi className="activity-tile-place" dir="auto">
          {occurrence.place}
        </bdi>
      )}
      {byTrainee && <span className="activity-tile-by">{shared.addedByTrainee}</span>}
      {occurrence.done && (
        <span className="activity-tile-check" role="img" aria-label={shared.doneLabel}>
          <LineIcon size={13}>{LINE_ICONS.check}</LineIcon>
        </span>
      )}
    </>
  );

  const props = {
    className: 'activity-tile',
    'data-activity-color': activityColor(occurrence.type),
    'data-done': occurrence.done || undefined,
    'data-by-trainee': byTrainee || undefined,
  };
  return onOpen ? (
    <button type="button" {...props} onClick={onOpen}>
      {content}
    </button>
  ) : (
    <div {...props}>{content}</div>
  );
}
