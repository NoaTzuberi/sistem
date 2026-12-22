import type { ActivityOccurrence } from '@sistem/types';
import { activityName, activityTimeLine, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import './CalendarActivity.css';

/** One of her own activities on the week calendar (Dec 22): read-only, dashed purple, "added by the trainee". */
export function CalendarActivity({ occurrence }: { occurrence: ActivityOccurrence }) {
  const language = useLanguage();
  const text = useCopy(sharedCopy).activities;
  const time = activityTimeLine(occurrence, language);
  return (
    <div className="pw-activity" data-done={occurrence.done || undefined}>
      <bdi className="pw-activity-name" dir="auto">
        {activityName(occurrence, language)}
      </bdi>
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
