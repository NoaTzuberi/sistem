import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IconPlus, IconRun } from '@tabler/icons-react';
import { useCopy } from '@sistem/shared';
import { cardioDetailPath, OWN_CARDIO_NEW, workoutLogPath, workoutPath, workoutSessionPath } from '../../../../app/config/routes';
import { SgEmptyState } from '../../../../components/common/SgEmptyState/SgEmptyState';
import { useAuth } from '../../../../services/auth/AuthContext';
import { OwnCardioList } from '../../../cardio/components/OwnCardioList/OwnCardioList';
import { useOwnCardioWorkouts } from '../../../cardio/hooks/useOwnCardioWorkouts';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { Eyebrow } from '../../../../components/common/Eyebrow/Eyebrow';
import { appCopy } from '../../../../copy';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { useWeekPlan } from '../../hooks/useWeekPlan';
import { useWorkoutHistory } from '../../hooks/useWorkoutHistory';
import { useFreeMenu } from '../../hooks/useFreeMenu';
import { toPlannedWorkouts, type PlannedWorkout } from '../../data/weekPlanDisplay';
import { addMonths, HISTORY_FILTERS, weekStartOf, type HistoryFilter, type MonthKey } from '../../data/historyDisplay';
import { StartConflictModal } from '../StartConflictModal/StartConflictModal';
import { LargeTitleHeader } from '../LargeTitleHeader/LargeTitleHeader';
import { SegmentedTabs } from '../SegmentedTabs/SegmentedTabs';
import { WeekHeader } from '../WeekHeader/WeekHeader';
import { PlanCoachMessage } from '../PlanCoachMessage/PlanCoachMessage';
import { UpNextCard } from '../UpNextCard/UpNextCard';
import { WorkoutTicketCarousel } from '../WorkoutTicketCarousel/WorkoutTicketCarousel';
import { EmptyWeekHero } from '../EmptyWeekHero/EmptyWeekHero';
import { QuickStartCards } from '../QuickStartCards/QuickStartCards';
import { useEmptyWeek } from '../../hooks/useEmptyWeek';
import { NextWeekLock } from '../NextWeekLock/NextWeekLock';
import { BlockWeekStage } from '../BlockWeekStage/BlockWeekStage';
import { LockedBlockWeeks } from '../LockedBlockWeeks/LockedBlockWeeks';
import { FreeWorkoutEntry } from '../FreeWorkoutEntry/FreeWorkoutEntry';
import { WorkoutPreviewSheet } from '../WorkoutPreviewSheet/WorkoutPreviewSheet';
import { FreeWorkoutSheet } from '../FreeWorkoutSheet/FreeWorkoutSheet';
import { FreeMenuSheet } from '../FreeMenuSheet/FreeMenuSheet';
import { HistorySummary } from '../HistorySummary/HistorySummary';
import { MonthCalendar } from '../MonthCalendar/MonthCalendar';
import { HistoryFilters } from '../HistoryFilters/HistoryFilters';
import { WorkoutLogGroup } from '../WorkoutLogGroup/WorkoutLogGroup';
import { workoutCopy } from '../../copy';
import { ActivitySheets } from '../../../activities/components/ActivitySheets/ActivitySheets';
import { useActivityWeek } from '../../../activities/hooks/useActivityWeek';
import { useActivitySheets } from '../../../activities/hooks/useActivitySheets';
import './WorkoutsScreen.css';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';

type WorkoutsTab = 'plan' | 'history';

const TAB_PARAM = 'tab';
const panelId = (tab: WorkoutsTab) => `workouts-panel-${tab}`;

/** The free filter only exists once free workouts do. */
const FILTERS: HistoryFilter[] = HISTORY_FILTERS;

/**
 * Trainee Workouts (PRD §5.4; docs/design/trainee-workouts.html): a sticky large title, the "Plan" tab
 * (this week from the server, next week, free workout) and the "History" tab (her completed logs on a
 * month calendar and by week). The tab lives in the URL (?tab=history). Nothing is made up: a part
 * without data is not drawn.
 */
interface WorkoutsScreenProps {
  /** The page puts the shell on the soft surface while the week is empty (AppShell names the screen's edges). */
  onEmptyWeekChange?: (isEmpty: boolean) => void;
}

export function WorkoutsScreen({ onEmptyWeekChange }: WorkoutsScreenProps = {}) {
  const copy = useCopy(workoutCopy);
  const eyebrow = useCopy(appCopy).eyebrow;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: WorkoutsTab = params.get(TAB_PARAM) === 'history' ? 'history' : 'plan';

  const { weekPlan, activeLog, coachName, error, isLoading, reload } = useWeekPlan();
  const starter = useStartWorkout();
  const [preview, setPreview] = useState<{ planned: PlannedWorkout; isNextWeek: boolean } | null>(null);
  // "+ free workout" opens the menu (strength / interval timer / free run); strength-only actions open the sheet.
  // Her own activities (Dec 22): the week's tiles, and the add sheet the free-workout menu can open.
  const activities = useActivityWeek();
  const [activityAddRequest, setActivityAddRequest] = useState(0);
  const freeMenu = useFreeMenu({ onActivity: () => setActivityAddRequest((count) => count + 1) });
  const activitySheets = useActivitySheets(activities, activityAddRequest);
  const occurrences = activities.week?.occurrences ?? [];
  const openFree = freeMenu.openStrength;
  // Self-guided = no live coaching: no "waiting for your coach" lines, her own tools instead.
  const coachingStatus = useAuth().user?.coachingStatus;
  const selfGuided = coachingStatus == null;
  const ownCardio = useOwnCardioWorkouts();
  // No plan this week (Dec 23): the designed empty state on the soft surface.
  const isEmptyWeek = tab === 'plan' && Boolean(weekPlan) && !weekPlan?.plan;
  const emptyWeek = useEmptyWeek(weekPlan?.weekStartDate ?? '', coachingStatus, coachName, activities.week);
  useEffect(() => onEmptyWeekChange?.(isEmptyWeek), [isEmptyWeek, onEmptyWeekChange]);

  // History: loaded the first time the tab opens, then kept.
  const [historySeen, setHistorySeen] = useState(tab === 'history');
  const [month, setMonth] = useState<MonthKey | null>(null);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [day, setDay] = useState<string | null>(null);
  const history = useWorkoutHistory(month, filter, day, historySeen);

  useEffect(() => {
    if (tab === 'history') setHistorySeen(true);
  }, [tab]);

  // The conflict modal replaces the sheet it came from.
  useEffect(() => {
    if (starter.conflict) setPreview(null);
  }, [starter.conflict]);

  function selectTab(next: WorkoutsTab) {
    if (next === tab) return;
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (next === 'history') updated.set(TAB_PARAM, next);
        else updated.delete(TAB_PARAM);
        return updated;
      },
      { replace: true },
    );
    window.scrollTo({ top: 0 });
  }

  function start(planned: PlannedWorkout) {
    const plan = weekPlan?.plan;
    if (!plan) return;
    // Her open session (maybe of another week) is resumed in one tap, as on Home.
    if (activeLog && activeLog.workoutId === planned.workout.id) navigate(workoutSessionPath(activeLog.logId));
    else void starter.start(plan.id, planned.workout.id);
  }

  /** A ticket: strength opens its preview sheet, cardio its own workout screen, external its page (mark done). */
  function openTicket(planned: PlannedWorkout) {
    const planId = weekPlan?.plan?.id;
    if (planned.workout.kind === 'cardio') {
      if (planId) navigate(cardioDetailPath(planId, planned.workout.id));
    } else if (planned.workout.kind === 'external') {
      if (planId) navigate(workoutPath(planId, planned.workout.id));
    } else {
      setPreview({ planned, isNextWeek: false });
    }
  }

  // History paging: the sentinel under the list loads the month before.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasMore, loadMore } = history;
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasMore) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, loadMore, tab]);

  const changeMonth = useCallback((next: MonthKey) => {
    setMonth(next);
    setDay(null);
  }, []);

  // The preview sheet is a strength workout's; a cardio workout opens its own page later in the week.
  const nextWeekFirst = weekPlan ? (toPlannedWorkouts(weekPlan.nextWeek.plan).find(({ workout }) => workout.kind !== 'cardio') ?? null) : null;

  const planPanel = (
    <>
      {isLoading && !weekPlan && <SplashScreen />}
      {error && !weekPlan && <StateMessage onRetry={reload}>{error}</StateMessage>}
      {weekPlan && (
        <>
          {/* A week of a multi-week plan: "שבוע 02 מתוך 4" on the pink stage, else the week's header. */}
          {weekPlan.plan?.block ? (
            <BlockWeekStage weekStartDate={weekPlan.weekStartDate} block={weekPlan.plan.block} />
          ) : (
            <WeekHeader
              weekStartDate={weekPlan.weekStartDate}
              workouts={weekPlan.workouts}
              doneCount={weekPlan.doneCount}
              activeDays={activities.week?.activeDays ?? null}
            />
          )}
          {weekPlan.plan && <PlanCoachMessage plan={weekPlan.plan} coachName={coachName} />}

          {isEmptyWeek ? (
            <>
              {/* No plan this week (Dec 23): the hero, her own workouts if any, three ways to move. */}
              <EmptyWeekHero line={emptyWeek.line} days={emptyWeek.days} activeDays={emptyWeek.activeDays} />
              {occurrences.length > 0 && (
                <>
                  <div className="workouts-section-head">
                    <h2 className="workouts-section-title" id="workouts-week-title">
                      {copy.plan.allWorkouts}
                    </h2>
                  </div>
                  <WorkoutTicketCarousel
                    workouts={[]}
                    label={copy.plan.allWorkouts}
                    onOpen={openTicket}
                    activities={occurrences}
                    onOpenActivity={activitySheets.openDetails}
                    onAddActivity={activitySheets.create}
                  />
                </>
              )}
              <QuickStartCards onStrength={openFree} onActivity={activitySheets.create} onRun={() => freeMenu.pick('run')} />
            </>
          ) : (
            <>
              {weekPlan.workouts.length === 0 ? (
                <div className="workouts-empty">
                  <StateMessage>{copy.list.noWorkoutsInPlan}</StateMessage>
                </div>
              ) : (
                <UpNextCard
                  next={weekPlan.next}
                  onStart={() => weekPlan.next && start(weekPlan.next)}
                  onPreview={() => weekPlan.next && setPreview({ planned: weekPlan.next, isNextWeek: false })}
                  isStarting={starter.isStarting}
                  error={preview ? null : starter.error}
                  onFreeWorkout={openFree}
                />
              )}

              {/* The week: the plan's workouts and her own (Dec 22), each on its day; "+ הוספת אימון" is its last tile. */}
              {weekPlan.workouts.length + occurrences.length > 0 && (
                <>
                  <div className="workouts-section-head">
                    <h2 className="workouts-section-title" id="workouts-week-title">
                      {copy.plan.allWorkouts}
                    </h2>
                  </div>
                  <WorkoutTicketCarousel
                    workouts={weekPlan.workouts}
                    label={copy.plan.allWorkouts}
                    onOpen={openTicket}
                    activities={occurrences}
                    onOpenActivity={activitySheets.openDetails}
                    onAddActivity={activitySheets.create}
                  />
                </>
              )}
            </>
          )}
          {activities.error && !activities.week && <StateMessage onRetry={activities.reload}>{activities.error}</StateMessage>}
          {activities.actionError && (
            <p className="workouts-error" role="alert">
              {activities.actionError}
            </p>
          )}

          {/* Her own runs (built by her, no plan) — for every trainee; the one action when there are none. */}
          {ownCardio.isLoaded && (
            <>
              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  {copy.selfGuided.cardioTitle}
                </h2>
                {ownCardio.workouts.length > 0 && (
                  <button type="button" className="workouts-section-link" onClick={() => navigate(OWN_CARDIO_NEW)}>
                    {copy.selfGuided.newRun}
                  </button>
                )}
              </div>
              {ownCardio.workouts.length > 0 ? (
                <OwnCardioList workouts={ownCardio.workouts} />
              ) : (
                <SgEmptyState
                  icon={<IconRun size={24} />}
                  title={copy.selfGuided.cardioEmptyTitle}
                  text={copy.selfGuided.cardioEmptyText}
                  actionLabel={copy.selfGuided.cardioAction}
                  onAction={() => navigate(OWN_CARDIO_NEW)}
                />
              )}
            </>
          )}

          {/* Next week comes from a coach: nothing to lock for a self-guided trainee. */}
          {/* The later weeks of her multi-week plan: locked until their Sunday. */}
          {weekPlan.lockedWeeks.length > 0 && (
            <>
              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  {copy.block.nextWeeks}
                </h2>
              </div>
              <LockedBlockWeeks weeks={weekPlan.lockedWeeks} nextWeekStartDate={weekPlan.nextWeek.weekStartDate} />
            </>
          )}

          {!selfGuided && weekPlan.lockedWeeks.length === 0 && (
            <>
              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  {copy.list.nextWeek}
                </h2>
              </div>
              <NextWeekLock
                weekStartDate={weekPlan.nextWeek.weekStartDate}
                firstWorkout={nextWeekFirst}
                onOpen={(planned) => setPreview({ planned, isNextWeek: true })}
              />
            </>
          )}

          {/* With a plan: a free workout as an extra (without one, the empty state above offers it). */}
          {weekPlan.plan && (
            <>
              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  {copy.plan.moreToMove}
                </h2>
              </div>
              <FreeWorkoutEntry onOpen={freeMenu.openMenu} />
            </>
          )}
        </>
      )}
    </>
  );

  const shownMonth = history.shownMonth;
  const historyPanel = (
    <>
      {history.isLoading && !history.today && <StateMessage>{copy.list.loading}</StateMessage>}
      {history.error && !history.today && <StateMessage onRetry={history.reload}>{history.error}</StateMessage>}
      {history.today && history.currentMonth && shownMonth && (
        <>
          <HistorySummary
            total={history.summary.total}
            inMonth={history.summary.inMonth}
            prs={history.summary.prs}
            month={history.currentMonth}
          />

          {!history.hasLogs ? (
            <div className="workouts-empty">
              <StateMessage>{copy.list.noCompletedLogs}</StateMessage>
            </div>
          ) : (
            <>
              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  <Eyebrow>{eyebrow.month}</Eyebrow>
                  {copy.history.monthTitle}
                </h2>
              </div>
              <MonthCalendar
                month={shownMonth}
                days={history.calendar}
                canGoNext={shownMonth < history.currentMonth}
                canGoPrevious={history.items.some((item) => item.date < `${shownMonth}-01`)}
                onPrevious={() => changeMonth(addMonths(shownMonth, -1))}
                onNext={() => changeMonth(addMonths(shownMonth, 1))}
                selectedDay={day}
                onSelectDay={(date) => setDay((current) => (current === date ? null : date))}
              />

              <div className="workouts-section-head">
                <h2 className="workouts-section-title">
                  <Eyebrow>{eyebrow.log}</Eyebrow>
                  {copy.history.logTitle}
                </h2>
                {day && (
                  <button type="button" className="workouts-section-link" onClick={() => setDay(null)}>
                    {copy.history.clearDay}
                  </button>
                )}
              </div>
              <HistoryFilters filters={FILTERS} selected={filter} onSelect={setFilter} />

              {!history.monthHasLogs && !day && <p className="workouts-note">{copy.history.emptyMonth}</p>}
              {day && history.groups.length === 0 && <p className="workouts-note">{copy.history.emptyDay}</p>}
              {history.groups.map((group) => (
                <WorkoutLogGroup
                  key={group.weekStartDate}
                  group={group}
                  currentWeekStart={weekStartOf(history.today!)}
                  timeZone={history.timeZone}
                />
              ))}
              {history.hasMore && <div ref={sentinel} className="workouts-sentinel" aria-hidden="true" />}
            </>
          )}
        </>
      )}
    </>
  );

  return (
    <div className="workouts-screen" data-ground={isEmptyWeek ? 'soft' : undefined}>
      <LargeTitleHeader
        title={copy.list.title}
        action={
          <button type="button" className="workouts-free-pill" onClick={freeMenu.openMenu} aria-haspopup="dialog">
            <span className="workouts-free-pill-icon" aria-hidden="true">
              <IconPlus size={13} stroke={3} />
            </span>
            {copy.screen.freeWorkout}
          </button>
        }
      >
        <SegmentedTabs
          tabs={[
            { id: 'plan', label: copy.screen.tabPlan },
            { id: 'history', label: copy.screen.tabHistory },
          ]}
          selected={tab}
          onSelect={selectTab}
          label={copy.screen.tabsLabel}
          panelId={panelId}
        />
      </LargeTitleHeader>

      <div key={tab} className="workouts-panel" role="tabpanel" id={panelId(tab)} aria-labelledby={`tab-${tab}`}>
        {tab === 'plan' ? planPanel : historyPanel}
      </div>

      <WorkoutPreviewSheet
        planned={preview?.planned ?? null}
        isNextWeek={preview?.isNextWeek ?? false}
        onClose={() => setPreview(null)}
        onStart={start}
        onViewLog={(logId) => navigate(workoutLogPath(logId))}
        isStarting={starter.isStarting}
        error={starter.error}
      />

      <ActivitySheets sheets={activitySheets} />
      <FreeMenuSheet isOpen={freeMenu.isMenuOpen} onClose={freeMenu.closeMenu} onPick={freeMenu.pick} />
      <FreeWorkoutSheet isOpen={freeMenu.isStrengthOpen} onClose={freeMenu.closeStrength} free={freeMenu.free} />

      <StartConflictModal
        active={starter.conflict}
        isBusy={starter.isStarting}
        onClose={starter.closeConflict}
        onResume={starter.resumeActive}
        onDiscardAndStart={() => void starter.discardActiveAndStart()}
      />
    </div>
  );
}
