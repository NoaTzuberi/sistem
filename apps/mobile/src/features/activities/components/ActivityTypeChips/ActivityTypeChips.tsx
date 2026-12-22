import type { ActivityTypeId } from '@sistem/types';
import { activityTypeLabel, useCopy, useLanguage } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
import { typeChoices } from '../../data/activityTypes';
import { ActivityIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityTypeChips.css';

interface ActivityTypeChipsProps {
  value: ActivityTypeId | null;
  fromQuestionnaire: readonly ActivityTypeId[];
  onChange: (type: ActivityTypeId) => void;
  labelledBy: string;
  invalid?: boolean;
}

/** Icon chips: her questionnaire's activities first ("from your questionnaire"), then the general list, then other. */
export function ActivityTypeChips({ value, fromQuestionnaire, onChange, labelledBy, invalid }: ActivityTypeChipsProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const choices = typeChoices(fromQuestionnaire);
  const mine = choices.filter((choice) => choice.fromQuestionnaire);
  const rest = choices.filter((choice) => !choice.fromQuestionnaire);

  const chip = ({ type }: { type: ActivityTypeId }) => (
    <button
      key={type}
      type="button"
      role="radio"
      aria-checked={value === type}
      className="activity-type-chip"
      onClick={() => onChange(type)}
    >
      <ActivityIcon type={type} size={16} />
      {activityTypeLabel(type, language)}
    </button>
  );

  return (
    <div className="activity-type-chips" role="radiogroup" aria-labelledby={labelledBy} aria-invalid={invalid || undefined}>
      {mine.length > 0 && (
        <>
          <p className="activity-type-group">{copy.fromQuestionnaire}</p>
          <div className="activity-type-row">{mine.map(chip)}</div>
        </>
      )}
      <div className="activity-type-row">{rest.map(chip)}</div>
    </div>
  );
}
