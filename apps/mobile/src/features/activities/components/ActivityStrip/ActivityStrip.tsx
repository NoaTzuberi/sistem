import type { ActivityOccurrence } from '@sistem/types';
import { ActivityTile } from '../ActivityTile/ActivityTile';
import './ActivityStrip.css';

interface ActivityStripProps {
  occurrences: ActivityOccurrence[];
  label: string;
  /** Coach mode: read-only, each tile says "added by the trainee". */
  byTrainee?: boolean;
}

/** Her own workouts of the week as a snapping row of tiles (like the workout tickets) — coach mode, read-only. */
export function ActivityStrip({ occurrences, label, byTrainee }: ActivityStripProps) {
  return (
    <ul className="activity-strip" aria-label={label}>
      {occurrences.map((occurrence) => (
        <li key={`${occurrence.activityId}:${occurrence.date}`} className="activity-strip-item">
          <ActivityTile occurrence={occurrence} byTrainee={byTrainee} />
        </li>
      ))}
    </ul>
  );
}
