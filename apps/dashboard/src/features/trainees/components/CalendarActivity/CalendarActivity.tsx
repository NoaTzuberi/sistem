import type { ActivityOccurrence } from '@sistem/types';
import { activityColor, activityName, activityTimeLine, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import { ActivityTypeIcon } from '../ActivityTypeIcon/ActivityTypeIcon';
import './CalendarActivity.css';

/**
 * One of her own workouts on the week calendar (Dec 22): read-only, in its type's color + icon (the same as in her
 * app, @sistem/shared activityLook.ts), dashed, "added by the trainee".
 */
export function CalendarActivity({ occurrence }: { occurrence: ActivityOccurrence }) {
  const language = useLanguage();
  const text = useCopy(sharedCopy).activities;
  const time = activityTimeLine(occurrence, language);
  return (
    <div className="pw-activity" data-activity-color={activityColor(occurrence.type)} data-done={occurrence.done || undefined}>
      <span className="pw-activity-head">
        <span className="pw-activity-badge">
          <ActivityTypeIcon type={occurrence.type} size={14} />
        </span>
        <bdi className="pw-activity-name" dir="auto">
          {activityName(occurrence, language)}
        </bdi>
      </span>
      {time && (
        <bdi className="pw-activity-time" dir="ltr">
          {time}
        </bdi>
      )}
      <span className="pw-activity-by">{text.addedByTrainee}</span>
      {occurrence.done && <span className="pw-activity-chip">{text.doneLabel} ✓</span>}
    </div>
  );
}
