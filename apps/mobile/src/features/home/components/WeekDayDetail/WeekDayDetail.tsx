import { Link } from 'react-router-dom';
import { fill, useCopy, useLanguage } from '@sistem/shared';
import { workoutLogPath, workoutPath } from '../../../../app/config/routes';
import { workoutCopy } from '../../../workouts/copy';
import { exerciseCountLabel } from '../../../workouts/data/workoutDisplay';
import { type PlannedWorkout, type WeekDay, isHebrewText } from '../../data/homeDisplay';
import { homeCopy } from '../../copy';
import { CardioWeekList } from '../../../cardio/components/CardioWeekList/CardioWeekList';
import './WeekDayDetail.css';

interface WeekDayDetailProps {
  day: WeekDay;
  planId: string | null;
}

/** The selected lane, read out: color chip + workout name + status — or "rest day · recovery". Tap → that workout. */
export function WeekDayDetail({ day, planId }: WeekDayDetailProps) {
  const copy = useCopy(homeCopy);
  const workoutText = useCopy(workoutCopy);
  const language = useLanguage();
  const strength = day.workouts.filter(({ workout }) => workout.kind !== 'cardio');
  const cardio = day.workouts.filter(({ workout }) => workout.kind === 'cardio');

  function statusOf({ workout }: PlannedWorkout): string {
    if (workout.status === 'done') return copy.week.done;
    if (workout.inProgress) return workoutText.status.inProgress;
    if (workout.status === 'missed') return workoutText.status.missed;
    const exercises = workout.kind === 'external' ? workoutText.external.meta : exerciseCountLabel(workout.exercises.length, workoutText, language);
    return fill(workout.isToday ? copy.week.today : copy.week.planned, { exercises });
  }

  return (
    <div className="week-day-detail" aria-live="polite">
      {day.workouts.length === 0 && (
        <p className="week-day-detail-row week-day-detail-rest">
          <span className="week-day-detail-chip" aria-hidden="true" />
          {copy.week.rest}
        </p>
      )}
      {planId &&
        strength.map((planned) => (
          <Link
            key={planned.workout.id}
            className={`week-day-detail-row ${planned.colorClass}`}
            // An external workout's log has no sets: its own page shows "done" (and undo) instead.
            to={planned.workout.logId && planned.workout.kind !== 'external' ? workoutLogPath(planned.workout.logId) : workoutPath(planId, planned.workout.id)}
          >
            <span className="week-day-detail-chip" aria-hidden="true" />
            <bdi
              className={'week-day-detail-name' + (isHebrewText(planned.workout.title) ? ' week-day-detail-name-he' : '')}
              dir="auto"
            >
              {planned.workout.title}
            </bdi>
            <span className="week-day-detail-status">{statusOf(planned)}</span>
          </Link>
        ))}
      {/* Cardio workouts of the day open their own page (the player). */}
      {planId && cardio.length > 0 && <CardioWeekList planId={planId} workouts={cardio.map(({ workout }) => workout)} showDay={false} />}
    </div>
  );
}
