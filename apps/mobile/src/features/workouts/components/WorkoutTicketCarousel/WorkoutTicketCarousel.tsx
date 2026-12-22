import type { ActivityOccurrence } from '@sistem/types';
import type { PlannedWorkout } from '../../data/weekPlanDisplay';
import { weekRowItems, weekRowKey } from '../../data/weekRow';
import { ActivityTile } from '../../../activities/components/ActivityTile/ActivityTile';
import { ActivityAddTile } from '../../../activities/components/ActivityAddTile/ActivityAddTile';
import { WorkoutTicket } from '../WorkoutTicket/WorkoutTicket';
import './WorkoutTicketCarousel.css';

interface WorkoutTicketCarouselProps {
  workouts: PlannedWorkout[];
  label: string;
  onOpen: (planned: PlannedWorkout) => void;
  /** Her own workouts (Dec 22): each on its day, next to that day's plan workouts. */
  activities?: ActivityOccurrence[];
  onOpenActivity?: (occurrence: ActivityOccurrence) => void;
  /** "+ הוספת אימון" as the last tile. */
  onAddActivity?: () => void;
}

/**
 * The week as a horizontal, snapping row of tickets (swipe; it scrolls with the reading direction): the plan's
 * workouts and her own workouts by day (data/weekRow.ts), then "+ הוספת אימון".
 */
export function WorkoutTicketCarousel({ workouts, label, onOpen, activities = [], onOpenActivity, onAddActivity }: WorkoutTicketCarouselProps) {
  return (
    <ul className="workout-ticket-carousel" aria-label={label}>
      {weekRowItems(workouts, activities).map((item) => (
        <li key={weekRowKey(item)} className="workout-ticket-carousel-item">
          {item.kind === 'workout' ? (
            <WorkoutTicket planned={item.planned} onOpen={() => onOpen(item.planned)} />
          ) : (
            <ActivityTile occurrence={item.occurrence} onOpen={onOpenActivity ? () => onOpenActivity(item.occurrence) : undefined} />
          )}
        </li>
      ))}
      {onAddActivity && (
        <li className="workout-ticket-carousel-item">
          <ActivityAddTile onAdd={onAddActivity} />
        </li>
      )}
    </ul>
  );
}
