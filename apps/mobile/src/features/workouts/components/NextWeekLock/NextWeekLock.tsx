import { IconLock } from '@tabler/icons-react';
import { formatWeekRange, useCopy, useLanguage } from '@sistem/shared';
import type { PlannedWorkout } from '../../data/weekPlanDisplay';
import { WorkoutTicket } from '../WorkoutTicket/WorkoutTicket';
import { workoutCopy } from '../../copy';
import './NextWeekLock.css';

interface NextWeekLockProps {
  weekStartDate: string;
  /** Next week's first workout when the coach has published it; null = not published yet (locked). */
  firstWorkout: PlannedWorkout | null;
  onOpen: (planned: PlannedWorkout) => void;
}

/**
 * Next week, one calm line (no empty box): not published yet → "your coach is preparing it"; published → "opens on
 * Sunday" and its first workout.
 */
export function NextWeekLock({ weekStartDate, firstWorkout, onOpen }: NextWeekLockProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const range = formatWeekRange(weekStartDate, language);

  if (firstWorkout) {
    return (
      <div className="next-week">
        <p className="next-week-lock next-week-lock-open">
          <IconLock size={14} stroke={2} className="next-week-lock-icon" aria-hidden="true" />
          <bdi className="next-week-lock-range">{range}</bdi>
          <span className="next-week-lock-note">{copy.emptyWeek.nextWeekOpens}</span>
        </p>
        <div className="next-week-ticket">
          <WorkoutTicket planned={firstWorkout} onOpen={() => onOpen(firstWorkout)} />
        </div>
      </div>
    );
  }

  return (
    <p className="next-week-lock">
      <IconLock size={14} stroke={2} className="next-week-lock-icon" aria-hidden="true" />
      <bdi className="next-week-lock-range">{range}</bdi>
      <span className="next-week-lock-note">{copy.plan.nextWeekLocked}</span>
    </p>
  );
}
