import { useCallback } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getPlan, getTrainee } from '../../../../services/coach/coachService';
import { sharedCopy, useCopy, useLoad } from '@sistem/shared';
import { traineePath } from '../../../../app/config/routes';
import { PillButton } from '../../../../components/common/PillButton/PillButton';
import { PlanEditor } from '../../components/PlanEditor/PlanEditor';
import './PlanBuilderPage.css';
import { planBuilderCopy } from '../../copy';
import type { BankStart, SplitOnlyRequest } from '../../types';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';

/** Loads the plan and its trainee, then hands them to the editor. */
export function PlanBuilderPage() {
  const shared = useCopy(sharedCopy);
  const copy = useCopy(planBuilderCopy);
  const { traineeId = '', planId = '' } = useParams();
  // Set by the Plans tab: the new (empty) plan starts from that AI draft, or from a split only (Phase 12b).
  const routeState = useLocation().state as { loadAiDraftId?: string; splitOnly?: SplitOnlyRequest; bankStart?: BankStart } | null;
  const loadAiDraftId = routeState?.loadAiDraftId;
  const splitOnly = routeState?.splitOnly;
  const load = useCallback(
    async () => {
      const [plan, { trainee }] = await Promise.all([getPlan(traineeId, planId), getTrainee(traineeId)]);
      return { plan, trainee };
    },
    [traineeId, planId],
  );
  const { data, error, isLoading, reload } = useLoad(load, copy.loadError);

  if (!data) {
    return (
      <div className="plan-builder-state">
        <Link to={traineePath(traineeId, 'plans')}>{copy.backToTrainee}</Link>
        {isLoading && <SplashScreen />}
        {error && (
          <p role="alert">
            {error} <PillButton size="sm" onClick={reload}>{shared.common.retry}</PillButton>
          </p>
        )}
      </div>
    );
  }

  // Keyed by plan: another plan starts with a fresh editor (draft, save state).
  return (
    <PlanEditor
      key={data.plan.id}
      traineeId={traineeId}
      traineeName={data.trainee.name}
      traineeAnswers={data.trainee.onboarding?.answers ?? null}
      currentWeekStart={data.trainee.currentWeekStart}
      initialPlan={data.plan}
      loadAiDraftId={loadAiDraftId}
      splitOnly={splitOnly}
      bankStart={routeState?.bankStart}
    />
  );
}
