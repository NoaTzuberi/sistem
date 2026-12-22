import type { ActivityOccurrence } from '@sistem/types';
import { useCopy } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
import { LINE_ICONS } from '../../data/activityIcons';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import { ActivityTile } from '../ActivityTile/ActivityTile';
import './ActivityStrip.css';

interface ActivityStripProps {
  occurrences: ActivityOccurrence[];
  label: string;
  /** Her week: tap a tile for its details. Coach views leave it out (read-only). */
  onOpen?: (occurrence: ActivityOccurrence) => void;
  /** Her week: the "+ activity" tile at the end. */
  onAdd?: () => void;
}

/** Her own workouts of the week as a snapping row of tiles (like the workout tickets), "+ workout" last. */
export function ActivityStrip({ occurrences, label, onOpen, onAdd }: ActivityStripProps) {
  const copy = useCopy(activitiesCopy);
  return (
    <ul className="activity-strip" aria-label={label}>
      {occurrences.map((occurrence) => (
        <li key={`${occurrence.activityId}:${occurrence.date}`} className="activity-strip-item">
          <ActivityTile occurrence={occurrence} onOpen={onOpen ? () => onOpen(occurrence) : undefined} />
        </li>
      ))}
      {onAdd && (
        <li className="activity-strip-item">
          <button type="button" className="activity-strip-add" onClick={onAdd}>
            <span className="activity-strip-plus">
              <LineIcon size={20}>{LINE_ICONS.plus}</LineIcon>
            </span>
            {copy.addAria}
          </button>
        </li>
      )}
    </ul>
  );
}
