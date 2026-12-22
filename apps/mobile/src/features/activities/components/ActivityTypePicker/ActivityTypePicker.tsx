import type { ActivityTypeId } from '@sistem/types';
import { activityTypeLabel, useCopy, useLanguage } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
import { activityColor, typeChoices } from '../../data/activityTypes';
import { ActivityBadge } from '../ActivityBadge/ActivityBadge';
import './ActivityTypePicker.css';

interface ActivityTypePickerProps {
  value: ActivityTypeId | null;
  fromQuestionnaire: readonly ActivityTypeId[];
  onChoose: (type: ActivityTypeId) => void;
  labelledBy: string;
}

/**
 * Step 1, "איזה אימון?": colored tiles, 3 per row — her questionnaire's activities first ("★ מהשאלון שלך"), then
 * every other type, "אחר" last. A tap chooses it and moves on to the details.
 */
export function ActivityTypePicker({ value, fromQuestionnaire, onChoose, labelledBy }: ActivityTypePickerProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const { mine, more } = typeChoices(fromQuestionnaire);

  const tile = (type: ActivityTypeId) => (
    <button
      key={type}
      type="button"
      role="radio"
      aria-checked={value === type}
      className="activity-pick"
      data-activity-color={activityColor(type)}
      onClick={() => onChoose(type)}
    >
      <ActivityBadge type={type} />
      <span className="activity-pick-name">{activityTypeLabel(type, language)}</span>
    </button>
  );

  return (
    <div className="activity-picker" role="radiogroup" aria-labelledby={labelledBy}>
      {mine.length > 0 && (
        <>
          <p className="activity-picker-label">
            <span className="activity-picker-star">★ {copy.fromQuestionnaire}</span>
          </p>
          <div className="activity-picker-grid">{mine.map(tile)}</div>
        </>
      )}
      <p className="activity-picker-label">{copy.moreTypes}</p>
      <div className="activity-picker-grid">{more.map(tile)}</div>
    </div>
  );
}
