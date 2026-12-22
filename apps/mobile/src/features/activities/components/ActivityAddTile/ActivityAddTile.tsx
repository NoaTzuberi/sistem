import { useCopy } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
import { LINE_ICONS } from '../../data/activityIcons';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityAddTile.css';

/** The prototype's pink "+" square and "הוספת אימון", the size of a ticket: opens the add sheet. */
export function ActivityAddTile({ onAdd }: { onAdd: () => void }) {
  const copy = useCopy(activitiesCopy);
  return (
    <button type="button" className="activity-add-tile" onClick={onAdd}>
      <span className="activity-add-tile-plus">
        <LineIcon size={20}>{LINE_ICONS.plus}</LineIcon>
      </span>
      {copy.addAria}
    </button>
  );
}
