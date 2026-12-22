import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCopy, useLoad } from '@sistem/shared';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { PillButton } from '../../../../components/common/PillButton/PillButton';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { getPlan } from '../../../../services/plans/plansService';
import { workoutLogPath } from '../../../../app/config/routes';
import { useActiveCoachings } from '../../../../hooks/useActiveCoachings';
import { StartConflictModal } from '../../components/StartConflictModal/StartConflictModal';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { useExternalWorkout } from '../../hooks/useExternalWorkout';
import { BackButton } from '../../components/BackButton/BackButton';
import { WorkoutDetailHero } from '../../components/WorkoutDetailHero/WorkoutDetailHero';
import { WorkoutCoachNote } from '../../components/WorkoutCoachNote/WorkoutCoachNote';
import { WorkoutExerciseCards } from '../../components/WorkoutExerciseCards/WorkoutExerciseCards';
import { workoutCopy } from '../../copy';
import './WorkoutDetailPage.css';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';

// One planned workout (PRD §5.4, direction B): the hero card with Start / Resume for this week's
// workouts (Phase 8), the coach's note and the exercises with the server's resolved sets.
export function WorkoutDetailPage() {
  const copy = useCopy(workoutCopy);
  const { planId = '', workoutId = '' } = useParams();
  const load = useCallback(() => getPlan(planId), [planId]);
  const { data: plan, error, isLoading, reload } = useLoad(load, copy.list.workoutLoadError);
  const workout = plan?.workouts.find((item) => item.id === workoutId);
  const starter = useStartWorkout();
  const external = useExternalWorkout(reload);
  const isExternal = workout?.kind === 'external';
  const { coachings } = useActiveCoachings(Boolean(workout?.notes));
  const coachName = coachings[0]?.coachName || null;

  // An external workout (a studio class): no session — she marks it done, or undoes that this week.
  const externalAction =
    plan && workout && isExternal ? (
      <>
        {workout.logId ? (
          <>
            <p className="wk-detail-done">{copy.external.done}</p>
            {plan.period === 'current' && (
              <PillButton variant="soft" onClick={() => void external.undo(workout.logId!)} loading={external.isSaving}>
                {copy.external.undo}
              </PillButton>
            )}
          </>
        ) : plan.period === 'current' ? (
          <PillButton onClick={() => void external.markDone(plan.id, workout.id)} loading={external.isSaving}>
            {copy.external.markDone}
          </PillButton>
        ) : plan.period === 'upcoming' ? (
          <p className="wk-detail-hint">{copy.external.notYet}</p>
        ) : null}
        {external.error && <p className="wk-detail-error">{external.error}</p>}
      </>
    ) : null;

  const action = isExternal
    ? externalAction
    : plan && workout ? (
      workout.logId ? (
        <Link className="wk-detail-log-link" to={workoutLogPath(workout.logId)}>
          {copy.list.viewLog}
        </Link>
      ) : plan.period === 'current' ? (
        <>
          <PillButton onClick={() => void starter.start(plan.id, workout.id)} loading={starter.isStarting}>
            {workout.inProgress ? copy.list.resumeWorkout : copy.list.startWorkout}
          </PillButton>
          {starter.error && <p className="wk-detail-error">{starter.error}</p>}
        </>
      ) : plan.period === 'upcoming' ? (
        <p className="wk-detail-hint">{copy.list.notStartableYet}</p>
      ) : null
    ) : null;

  return (
    <AppShell bleed surface="soft">
      <div className="wk-detail">
        <div className="wk-detail-top">
          <BackButton variant="disc" />
        </div>

        {isLoading && !plan && <SplashScreen />}
        {error && !plan && <StateMessage onRetry={reload}>{error}</StateMessage>}
        {plan && !workout && <StateMessage>{copy.list.workoutNotFound}</StateMessage>}

        {plan && workout && (
          <>
            <WorkoutDetailHero plan={plan} workout={workout} action={action} />
            {workout.notes && <WorkoutCoachNote text={workout.notes} coachName={coachName} />}
            {isExternal ? <p className="wk-detail-external">{copy.external.explain}</p> : <WorkoutExerciseCards exercises={workout.exercises} />}
          </>
        )}
      </div>
      <StartConflictModal
        active={starter.conflict}
        isBusy={starter.isStarting}
        onClose={starter.closeConflict}
        onResume={starter.resumeActive}
        onDiscardAndStart={() => void starter.discardActiveAndStart()}
      />
    </AppShell>
  );
}
