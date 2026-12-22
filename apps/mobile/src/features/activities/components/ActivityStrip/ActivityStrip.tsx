import type { ActivityOccurrence } from '@sistem/types';
import { IconPlus } from '@tabler/icons-react';
import { useCopy } from '@sistem/shared';
import { activitiesCopy } from '../../copy';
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

/** Her activities of the week as a snapping row of tiles (like the workout tickets), "+ activity" last. */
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
          <button type="button" className="activity-strip-add" onClick={onAdd} aria-label={copy.addAria}>
            <IconPlus size={22} stroke={2.2} aria-hidden="true" />
            {copy.addButton}
          </button>
        </li>
      )}
    </ul>
  );
}
