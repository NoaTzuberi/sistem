import type { ActivityOccurrence } from '@sistem/types';
import { activityColor, activityName, activityTimeLine, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import { Icon } from '../../../../components/common/Icon/Icon';
import { ActivityTypeIcon } from '../ActivityTypeIcon/ActivityTypeIcon';
import './CalendarActivity.css';

/**
 * One of her own workouts on the week calendar (Dec 22): read-only, in its type's color + icon (the same as in her
 * app, @sistem/shared activityLook.ts), dashed. Row 1 = icon + name (one line), row 2 = time, row 3 = done; a small
 * person badge in the top end corner says "added by the trainee".
 */
export function CalendarActivity({ occurrence }: { occurrence: ActivityOccurrence }) {
  const language = useLanguage();
  const text = useCopy(sharedCopy).activities;
  const name = activityName(occurrence, language);
  const time = activityTimeLine(occurrence, language);
  return (
    <div className="pw-activity" data-activity-color={activityColor(occurrence.type)} data-done={occurrence.done || undefined}>
      <span className="pw-activity-by" role="img" aria-label={text.addedByTrainee} title={text.addedByTrainee}>
        <Icon name="person" size="sm" />
      </span>
      <span className="pw-activity-head">
        <span className="pw-activity-badge">
          <ActivityTypeIcon type={occurrence.type} size={16} />
        </span>
        <bdi className="pw-activity-name" dir="auto" title={name}>
          {name}
        </bdi>
      </span>
      {time && (
        <bdi className="pw-activity-time" dir="ltr">
          {time}
        </bdi>
      )}
      {occurrence.done && <span className="pw-activity-chip">{text.doneLabel} ✓</span>}
    </div>
  );
}
