import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { IconBarbell, IconChevronLeft, IconDots, IconMessageCircle, IconSalad } from '@tabler/icons-react';
import { fill, formatPlural, sharedCopy, splitLabel, traineeStatusLabel, useCopy, useLanguage, useLoad, useServerNow } from '@sistem/shared';
import { ROUTES, coachThreadPath } from '../../../../app/config/routes';
import { Toast } from '../../../../components/common/Toast/Toast';
import { useToast } from '../../../../hooks/useToast';
import { Eyebrow } from '../../../../components/common/Eyebrow/Eyebrow';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { appCopy } from '../../../../copy';
import { getTrainee } from '../../../../services/coach/coachService';
import { SegmentedTabs } from '../../../workouts/components/SegmentedTabs/SegmentedTabs';
import { coachCopy } from '../../copy';
import { localDateOf, monthYearOf, weekEyebrow } from '../../data/coachMode';
import { DEFAULT_TRAINEE_TAB, TRAINEE_TABS, TRAINEE_TAB_PARAM, type TraineeTab, traineeTabOf } from '../../data/traineeTabs';
import { CoachAvatar } from '../../components/CoachAvatar/CoachAvatar';
import { CoachScreen } from '../../components/CoachScreen/CoachScreen';
import { CoachStage } from '../../components/CoachStage/CoachStage';
import { TraineeBody } from '../../components/TraineeBody/TraineeBody';
import { TraineeNutritionTab } from '../../components/TraineeNutritionTab/TraineeNutritionTab';
import { TraineeOverview } from '../../components/TraineeOverview/TraineeOverview';
import { TraineeWorkouts } from '../../components/TraineeWorkouts/TraineeWorkouts';
import { QuickMessageSheet } from '../../components/QuickMessageSheet/QuickMessageSheet';
import { PlanQuickEditSheet } from '../../components/PlanQuickEditSheet/PlanQuickEditSheet';
import { useQuickMessage } from '../../hooks/useQuickMessage';
import { usePlanQuickEdit } from '../../hooks/usePlanQuickEdit';
import { TraineeDetailsSheet } from '../../components/TraineeDetailsSheet/TraineeDetailsSheet';
import { useTraineeDetailsSheet } from '../../hooks/useTraineeDetailsSheet';
import { EndCoachingSheet } from '../../components/EndCoachingSheet/EndCoachingSheet';
import { useTraineeEndCoaching } from '../../hooks/useTraineeEndCoaching';
import './TraineeDetailPage.css';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';

// Coach mode: one trainee (docs/design/coach-app.html) — read in Phase A; Phase B adds the message and light edit sheets. The server answers 404 for a
// trainee who is not this coach's (no live coaching), which shows as the load error.
export function TraineeDetailPage() {
  const { traineeId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = traineeTabOf(searchParams.get(TRAINEE_TAB_PARAM));
  const copy = useCopy(coachCopy);
  const shared = useCopy(sharedCopy);
  const eyebrow = useCopy(appCopy).eyebrow;
  const language = useLanguage();
  const load = useCallback(() => getTrainee(traineeId), [traineeId]);
  const { data, error, isLoading, reload } = useLoad(load, shared.coach.loadTraineeError);
  const nowMs = useServerNow(data?.serverTime);
  const trainee = data?.trainee;
  const ending = useTraineeEndCoaching(traineeId);
  const navigate = useNavigate();
  const { toastMessage, toastAction, showToast } = useToast();
  const details = useTraineeDetailsSheet(showToast);
  // Bumped by "לשאלון המלא": the Body tab opens her questionnaire and scrolls to it.
  const [questionnaireRequest, setQuestionnaireRequest] = useState(0);
  // Bumped after a light edit: the plan lists below load again.
  const [plansVersion, setPlansVersion] = useState(0);
  const onPlansChanged = useCallback(() => {
    reload();
    setPlansVersion((version) => version + 1);
  }, [reload]);
  const edit = usePlanQuickEdit(trainee, trainee ? localDateOf(nowMs, trainee.timezone) : '', showToast, onPlansChanged);
  const quick = useQuickMessage(
    useCallback(
      (recipient) => showToast(copy.messages.sent, { label: copy.messages.openThread, onSelect: () => navigate(coachThreadPath(recipient.id)) }),
      [showToast, navigate, copy.messages.sent, copy.messages.openThread],
    ),
  );

  function selectTab(next: TraineeTab) {
    setSearchParams(next === DEFAULT_TRAINEE_TAB ? {} : { [TRAINEE_TAB_PARAM]: next }, { replace: true });
  }

  const sub = trainee
    ? [
        fill(copy.detail.since, { date: monthYearOf(trainee.coachingStartedAt, trainee.timezone) }),
        trainee.thisWeek?.splitId ? splitLabel(trainee.thisWeek.splitId, language) : null,
        trainee.thisWeek && trainee.thisWeek.planned > 0 ? formatPlural(language, copy.detail.perWeek, trainee.thisWeek.planned) : null,
      ].filter(Boolean)
    : [];

  return (
    <CoachScreen
      inkTop
      top={
        <CoachStage labelledBy="coach-trainee-name">
          <div className="coach-stage-bar">
            <Link className="coach-stage-round" to={ROUTES.COACH_TRAINEES} aria-label={copy.detail.back}>
              <IconChevronLeft className="flip-rtl" size={18} stroke={2.2} aria-hidden="true" />
            </Link>
            <span className="coach-stage-spacer" />
            <Eyebrow keepInEnglish>
              {trainee?.coachingWeek ? `${eyebrow.trainee} · ${weekEyebrow(eyebrow.week, trainee.coachingWeek)}` : eyebrow.trainee}
            </Eyebrow>
            {trainee && (
              <button type="button" className="coach-stage-round" aria-label={copy.details.open} aria-haspopup="dialog" onClick={details.open}>
                <IconDots size={18} stroke={2.2} aria-hidden="true" />
              </button>
            )}
          </div>
          {trainee && (
            <>
              {/* Her name and photo open her details too (the ⋯ is the same sheet). */}
              <div className="coach-trainee-id">
                {/* The photo is a second, pointer-only way in; the name button below is the one for keyboard and screen readers. */}
                <button type="button" className="coach-trainee-avatar-button" tabIndex={-1} aria-hidden="true" onClick={details.open}>
                  <CoachAvatar name={trainee.name} seed={trainee.id} photoUrl={trainee.avatar?.url} size="xl" />
                </button>
                <div className="coach-trainee-id-text">
                  <h1 className="coach-trainee-name display-title" id="coach-trainee-name">
                    <button type="button" className="coach-trainee-name-button" aria-haspopup="dialog" onClick={details.open}>
                      <bdi>{trainee.name}</bdi>
                    </button>
                  </h1>
                  <span className={`coach-trainee-status coach-trainee-status-${trainee.status}`}>
                    <span className="coach-trainee-status-dot" aria-hidden="true" />
                    {traineeStatusLabel(trainee.status, language)}
                  </span>
                </div>
              </div>
              <p className="coach-trainee-sub">{sub.join(' · ')}</p>
              <div className="coach-trainee-actions" role="group" aria-label={copy.detail.actionsLabel}>
                <button
                  type="button"
                  className="coach-trainee-action coach-trainee-action-primary"
                  aria-haspopup="dialog"
                  onClick={() => quick.open({ id: trainee.id, name: trainee.name, avatarUrl: trainee.avatar?.url })}
                >
                  <span className="coach-trainee-action-disc">
                    <IconMessageCircle size={20} aria-hidden="true" />
                  </span>
                  <span className="coach-trainee-action-label">{copy.detail.actions.message}</span>
                </button>
                <button type="button" className="coach-trainee-action" aria-haspopup="dialog" onClick={() => edit.open()}>
                  <span className="coach-trainee-action-disc">
                    <IconBarbell size={20} aria-hidden="true" />
                  </span>
                  <span className="coach-trainee-action-label">{copy.detail.actions.plan}</span>
                </button>
                <button type="button" className="coach-trainee-action" onClick={() => selectTab('nutrition')}>
                  <span className="coach-trainee-action-disc">
                    <IconSalad size={20} aria-hidden="true" />
                  </span>
                  <span className="coach-trainee-action-label">{copy.detail.actions.nutrition}</span>
                </button>
              </div>
              <div className="coach-trainee-tabs">
                <SegmentedTabs
                  className="coach-tabs"
                  tabs={TRAINEE_TABS.map((id) => ({ id, label: copy.detail.tabs[id] }))}
                  selected={tab}
                  onSelect={selectTab}
                  label={copy.detail.tabsLabel}
                  panelId={() => 'coach-trainee-panel'}
                />
              </div>
            </>
          )}
        </CoachStage>
      }
    >
      {isLoading && !trainee && <SplashScreen />}
      {error && !trainee && <StateMessage onRetry={reload}>{error}</StateMessage>}

      {trainee && (
        <>
          <section role="tabpanel" id="coach-trainee-panel" aria-labelledby={`tab-${tab}`} className="coach-trainee-panel">
            {tab === 'overview' && <TraineeOverview trainee={trainee} today={localDateOf(nowMs, trainee.timezone)} onOpenTab={selectTab} />}
            {tab === 'workouts' && (
              <TraineeWorkouts
                trainee={trainee}
                onPlansChanged={onPlansChanged}
                plansVersion={plansVersion}
                onOpenEdit={() => void edit.open()}
              />
            )}
            {tab === 'nutrition' && <TraineeNutritionTab traineeId={trainee.id} />}
            {tab === 'body' && <TraineeBody trainee={trainee} questionnaireRequest={questionnaireRequest} />}
          </section>
          <PlanQuickEditSheet edit={edit} answers={trainee.onboarding?.answers} traineeName={trainee.name} />
          <TraineeDetailsSheet
            trainee={trainee}
            today={localDateOf(nowMs, trainee.timezone)}
            sheet={details}
            onOpenQuestionnaire={() => {
              selectTab('body');
              setQuestionnaireRequest((request) => request + 1);
            }}
            onEndCoaching={ending.ask}
          />
          <EndCoachingSheet
            name={trainee.name}
            isOpen={ending.isConfirming}
            isEnding={ending.isEnding}
            error={ending.error}
            onConfirm={() => void ending.confirm()}
            onCancel={ending.cancel}
          />
        </>
      )}
      <QuickMessageSheet quick={quick} />
      <Toast message={toastMessage} action={toastAction} />
    </CoachScreen>
  );
}
