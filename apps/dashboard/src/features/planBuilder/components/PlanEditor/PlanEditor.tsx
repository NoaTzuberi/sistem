import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { AiPlanExercise, AiSplitOption, AiTrainingRecommendation, CoachPlan, ExerciseFacts, PlanIssue, TrainingSlot, OnboardingAnswers } from '@sistem/types';
import { DUPLICATE_WEEK_STATE, traineePath } from '../../../../app/config/routes';
import type { ActionMenuItem } from '../../../../components/common/ActionMenu/ActionMenu';
import { Toast } from '../../../../components/common/Toast/Toast';
import { ConfirmDialog } from '../../../../components/common/ConfirmDialog/ConfirmDialog';
import { useToast } from '../../../../hooks/useToast';
import { useUndoToast } from '../../../../hooks/useUndoToast';
import { WORKOUT_UNDO_MS } from '../../data/planDefaults';
import { fill, findWorkoutType, formatPlural, formatWeekSpan, sharedCopy, splitLabel, useCopy, useLanguage } from '@sistem/shared';
import { PublishModal } from '../../../../components/common/PublishModal/PublishModal';
import type { PublishSummary } from '../../../../components/common/PublishModal/PublishModal';
import { appCopy } from '../../../../copy';
import { usePublishFlow } from '../../../../hooks/usePublishFlow';
import { usePlanEditor } from '../../hooks/usePlanEditor';
import { usePlanSendNote } from '../../../sendDefaults/hooks/usePlanSendNote';
import { SendNoteSection } from '../../../sendDefaults/components/SendNoteSection/SendNoteSection';
import { workoutColorClass } from '../../data/workoutColors';
import { workoutTabId } from '../../data/workoutTabs';
import { addExerciseToWorkout, bankWorkoutToDraft, moveItem, workoutToInput } from '../../planDraft';
import type { DraftWorkout } from '../../types';
import { BuilderHeader } from '../BuilderHeader/BuilderHeader';
import { BlockRibbon } from '../BlockRibbon/BlockRibbon';
import { BlockControls } from '../BlockControls/BlockControls';
import { usePlanBlock } from '../../hooks/usePlanBlock';
import { progressChipFor, weekColorClass } from '../../data/blockWeeks';
import { LibrarySheet } from '../LibrarySheet/LibrarySheet';
import { StartCards } from '../StartCards/StartCards';
import { WorkoutCard } from '../WorkoutCard/WorkoutCard';
import { WorkoutTabs } from '../WorkoutTabs/WorkoutTabs';
import { CardioWorkoutCard } from '../CardioWorkoutCard/CardioWorkoutCard';
import { ExternalWorkoutCard } from '../ExternalWorkoutCard/ExternalWorkoutCard';
import { TraineeHighlights } from '../TraineeHighlights/TraineeHighlights';
import { workoutLetter } from '../../data/workoutLetters';
import { usePlanWorkouts } from '../../hooks/usePlanWorkouts';
import { useLatestAiDraft } from '../../../aiDraft/hooks/useLatestAiDraft';
import { applyAiDraft, draftWorkoutsFromSplit } from '../../../aiDraft/aiDraftToPlan';
import { useTrainingConfig } from '../../../trainingConfig/useTrainingConfig';
import type { BankStart, SplitOnlyRequest } from '../../types';
import type { BankTemplate } from '@sistem/types';
import { BankPickerSheet } from '../../../workoutBank/components/BankPickerSheet/BankPickerSheet';
import { getBankTemplate, saveToBank } from '../../../../services/workoutBank/workoutBankService';
import { AiDraftSheet } from '../../../aiDraft/components/AiDraftSheet/AiDraftSheet';
import { aiDraftCopy } from '../../../aiDraft/copy';
import { traineesCopy } from '../../../trainees/copy';
import './PlanEditor.css';
import { planBuilderCopy } from '../../copy';

interface PlanEditorProps {
  traineeId: string;
  traineeName: string;
  /** Her questionnaire answers: the "דגשים" card at the top (Dec 22). */
  traineeAnswers: OnboardingAnswers | null;
  /** The trainee's current week, from the server — labels this plan 'This week' / 'Next week'. */
  currentWeekStart: string;
  initialPlan: CoachPlan;
  /** Fill this (empty, draft) plan from that AI draft once it is loaded ("Use full AI plan"). */
  loadAiDraftId?: string;
  /** Phase 12b "Use split only": empty typed workouts of that split, the AI's picks as slot suggestions. */
  splitOnly?: SplitOnlyRequest;
  /** "הוספה לאימון" from the workout bank page: added once, as a new workout of this week. */
  bankStart?: BankStart;
}

export function PlanEditor({ traineeId, traineeName, traineeAnswers, currentWeekStart, initialPlan, loadAiDraftId, splitOnly, bankStart }: PlanEditorProps) {
  const language = useLanguage();
  const aiText = useCopy(aiDraftCopy);
  const copy = useCopy(planBuilderCopy);
  const traineeText = useCopy(traineesCopy);
  const flowText = useCopy(sharedCopy).newPlanFlow;
  const navigate = useNavigate();
  const location = useLocation();
  const ai = useLatestAiDraft(traineeId);
  const { plan, draft, updateDraft, saveStatus, isDirty, issues, error, save, publish, unpublish, remove, applyPlan } = usePlanEditor(
    traineeId,
    initialPlan,
  );
  const [isBusy, setIsBusy] = useState(false);
  /** "מחיקת הטיוטה" (a standalone draft): the confirm sheet is up. */
  const [isDeleteDraftAsked, setIsDeleteDraftAsked] = useState(false);
  const config = useTrainingConfig();
  // The two side sheets. At most one is open; closed, neither is in the page.
  const [openSheet, setOpenSheet] = useState<'library' | 'ai' | 'bank' | null>(null);
  // The slot the library was opened for ("+ Add" on a slot); undefined = any exercise.
  const [librarySlot, setLibrarySlot] = useState<TrainingSlot>();
  const { toastMessage, showToast } = useToast();
  // A deleted workout comes back from the toast ("Undo"); the change goes through the plan's save like any edit.
  const { undoMessage, offerUndo, undo } = useUndoToast();
  const panelId = useId();

  const isPublished = plan.status === 'published';
  const { workouts } = draft;
  // The workout on screen (the library adds to it); without a valid selection, the first.
  // The open workout (in the URL) and adding / duplicating / removing any kind of workout in this week.
  const planWorkouts = usePlanWorkouts({
    workouts,
    setWorkouts,
    placeholderTitle: (n) => workoutLetter(n - 1),
    onDuplicated: (source) => showToast(fill(copy.toastDuplicated, { name: source.title.trim() || copy.untitledWorkout })),
    onRemoved: (workout, restore) =>
      offerUndo({
        message: fill(copy.toastWorkoutDeleted, { name: workout.title.trim() || copy.untitledWorkout }),
        onUndo: restore,
        durationMs: WORKOUT_UNDO_MS,
      }),
  });
  const { selected, selectedIndex } = planWorkouts;
  // A multi-week plan: the ribbon, its controls, and each exercise's change vs the week before.
  const planBlock = usePlanBlock({ traineeId, plan, save, applyPlan, notify: showToast });
  const block = planBlock.block;
  const blockText = copy.block;
  // A block's publish checks every week: problems of OTHER weeks are listed by week, never pinned on this week's rows.
  const isOtherWeek = (issue: PlanIssue) => block !== undefined && issue.blockWeek !== undefined && issue.blockWeek !== block.week;
  const weekIssues = issues.filter((issue) => !isOtherWeek(issue));
  const planIssues = issues
    .filter((issue) => issue.workoutIndex === undefined || isOtherWeek(issue))
    .map((issue) => (isOtherWeek(issue) ? { ...issue, message: fill(blockText.issueInWeek, { n: issue.blockWeek!, message: issue.message }) } : issue));
  const plansTab = traineePath(traineeId, 'plans');
  const sharedText = useCopy(sharedCopy);
  const appText = useCopy(appCopy);
  // Publishing goes through the designed modal (confirm → the existing publish call → celebration).
  // The modal is the send sheet: the message + tip chosen there go out with the publish.
  const sendNote = usePlanSendNote('workouts');
  const publishFlow = usePublishFlow(async () => {
    const note = await sendNote.take();
    return runAction(() => publish(note));
  });
  const exerciseCount = workouts.reduce((total, workout) => total + workout.exercises.length, 0);
  const publishSummary: PublishSummary = {
    kind: 'plan',
    title: [plan.splitId ? splitLabel(plan.splitId, language) : null, formatWeekSpan(plan.weekStartDate, language)].filter(Boolean).join(' · '),
    chips: [
      { id: 'workouts', label: formatPlural(language, appText.publish.workouts, workouts.length) },
      { id: 'exercises', label: formatPlural(language, sharedText.coach.exerciseCount, exerciseCount) },
    ],
    workouts: workouts.map((workout, index) => ({ id: workout.key, name: workout.title, colorClass: workoutColorClass(index) })),
  };
  // Only one workout is on screen, so the tabs mark the ones the server found a problem in.
  const issueKeys = useMemo(
    () => new Set(weekIssues.flatMap((issue) => (issue.workoutIndex !== undefined && workouts[issue.workoutIndex] ? [workouts[issue.workoutIndex].key] : []))),
    [weekIssues, workouts],
  );

  // Each workout in its own identity color (the prototype's tabs); a multi-week plan keeps the week's color.
  const colorClassFor = (index: number) => (block ? 'workout-color-week' : workoutColorClass(index));

  function setWorkouts(update: (current: DraftWorkout[]) => DraftWorkout[]) {
    updateDraft((current) => ({ ...current, workouts: update(current.workouts) }));
  }

  function loadAiDraft(recommendation: AiTrainingRecommendation) {
    if (!recommendation.output) return;
    // The editor's draft is replaced; autosave stores it through the normal plan rules.
    let firstKey: string | undefined;
    updateDraft((current) => {
      const next = applyAiDraft(current, recommendation);
      firstKey = next.workouts[0]?.key;
      return next;
    });
    planWorkouts.select(firstKey ? { key: firstKey } : undefined);
  }

  /** "Use split only": one typed, empty workout per day of the split. */
  function loadSplit(splitId: string, daysPerWeek: number, recommendationId: string | undefined) {
    if (!config) return 0;
    const linked = recommendationId && ai.latest?.id === recommendationId ? ai.latest.output : null;
    const splitWorkouts = draftWorkoutsFromSplit(config, splitId, daysPerWeek, language, linked);
    updateDraft((current) => ({
      ...current,
      splitId,
      aiRecommendationId: recommendationId ?? current.aiRecommendationId,
      workouts: splitWorkouts,
    }));
    planWorkouts.select(splitWorkouts[0]);
    return splitWorkouts.length;
  }

  // The AI's picks for a workout of the linked draft (same position and workout type): offered in its empty slots.
  function suggestionsFor(index: number): AiPlanExercise[] | undefined {
    const output = ai.latest?.id === draft.aiRecommendationId ? ai.latest?.output : undefined;
    const aiWorkout = output?.splitId ? output.workouts[index] : undefined;
    return aiWorkout && aiWorkout.workoutType === workouts[index]?.workoutType ? aiWorkout.exercises : undefined;
  }

  /** The AI sheet's two "load" paths replace the plan's workouts — ask first when there are any. */
  function confirmReplace(): boolean {
    return workouts.length === 0 || window.confirm(aiText.training.replaceConfirm);
  }

  function handleUseFullPlan(recommendation: AiTrainingRecommendation) {
    if (isPublished || !confirmReplace()) return;
    loadAiDraft(recommendation);
    setOpenSheet(null);
    showToast(copy.toastAiLoaded);
  }

  function handleUseSplitOnly(option: Pick<AiSplitOption, 'splitId' | 'daysPerWeek'>, recommendation: AiTrainingRecommendation) {
    if (isPublished || !config || !confirmReplace()) return;
    const count = loadSplit(option.splitId, option.daysPerWeek, recommendation.id);
    setOpenSheet(null);
    showToast(fill(copy.toastSplitLoaded, { count }));
  }

  // "Use full AI plan" / "Use split only" from the Plans tab: once, into the empty draft; the
  // router state is cleared so a reload never loads it again.
  const autoLoaded = useRef(false);
  useEffect(() => {
    if (autoLoaded.current) return;
    if (loadAiDraftId && ai.ready?.id === loadAiDraftId) {
      autoLoaded.current = true;
      if (!isPublished && workouts.length === 0) loadAiDraft(ai.ready);
    } else if (splitOnly && config && (!splitOnly.recommendationId || !ai.isLoading)) {
      autoLoaded.current = true;
      if (!isPublished && workouts.length === 0) loadSplit(splitOnly.splitId, splitOnly.daysPerWeek, splitOnly.recommendationId);
    } else return;
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the draft / config arrives
  }, [loadAiDraftId, splitOnly, ai.ready, ai.isLoading, config]);


  /** A bank workout copied in as a new workout of this week (everything in it stays editable). */
  function addFromBank(template: BankTemplate, withWarmup: boolean) {
    planWorkouts.addWorkout(bankWorkoutToDraft(template, withWarmup));
    setOpenSheet(null);
    showToast(fill(copy.bank.toastAdded, { name: template.title }));
  }

  // From the bank page ("הוספה לאימון" → her new plan / this plan): once; the router state is cleared.
  const bankAdded = useRef(false);
  useEffect(() => {
    if (!bankStart || bankAdded.current) return;
    bankAdded.current = true;
    navigate(location.pathname, { replace: true, state: null });
    void getBankTemplate(bankStart.templateId)
      .then((template) => addFromBank(template, bankStart.withWarmup))
      .catch(() => showToast(copy.bank.loadError));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, with the route state
  }, [bankStart]);

  /** "שמירה לבנק שלי": this workout as one of her own bank workouts. */
  async function handleSaveToBank() {
    if (!selected) return;
    try {
      await saveToBank({ workout: workoutToInput(selected, selectedIndex) });
      showToast(fill(copy.bank.toastSaved, { name: selected.title.trim() || workoutLetter(selectedIndex) }));
    } catch {
      showToast(copy.bank.saveError);
    }
  }

  function handleClearWeek() {
    if (!window.confirm(copy.clearWeekConfirm)) return;
    setWorkouts(() => []);
  }

  function openLibrary(slot?: TrainingSlot) {
    setLibrarySlot(slot);
    setOpenSheet('library');
  }

  // From the library sheet. Opened for a slot: into that slot (any number — slots are suggestions).
  // Otherwise into the first shown slot that fits it (typed workout), else "Other".
  function handleAddExercise(facts: ExerciseFacts): boolean {
    if (!selected) return false;
    const next = addExerciseToWorkout(selected, facts, findWorkoutType(config, selected.workoutType), librarySlot?.id);
    setWorkouts((current) => current.map((workout) => (workout.key === next.key ? next : workout)));
    showToast(fill(copy.toastAdded, { name: facts.name }));
    return true;
  }

  async function runAction(action: () => Promise<boolean>): Promise<boolean> {
    setIsBusy(true);
    try {
      return await action();
    } finally {
      setIsBusy(false);
    }
  }

  function handlePublish() {
    sendNote.reset();
    publishFlow.open();
  }

  function handleUnpublish() {
    if (isDirty && !window.confirm(copy.unpublishDirtyConfirm)) return;
    const confirmText = block
      ? fill(blockText.unpublishConfirm, { count: block.lengthWeeks, name: traineeName })
      : fill(copy.unpublishConfirm, { name: traineeName });
    if (!isDirty && !window.confirm(confirmText)) return;
    void runAction(unpublish);
  }

  // A standalone draft = the same "מחיקת הטיוטה" sheet as the new-plan popover's week card.
  const isStandaloneDraft = plan.status === 'draft' && !block;

  async function handleDelete() {
    if (isStandaloneDraft) {
      setIsDeleteDraftAsked(true);
      return;
    }
    if (!window.confirm(block ? fill(blockText.deleteConfirm, { count: block.lengthWeeks }) : copy.deleteConfirm)) return;
    if (await runAction(remove)) navigate(plansTab, { replace: true });
  }

  async function confirmDeleteDraft() {
    const deleted = await runAction(remove);
    setIsDeleteDraftAsked(false);
    if (deleted) navigate(plansTab, { replace: true });
  }

  // "Duplicate last week" is the server's own flow: the trainee's week picker, in duplicate mode.
  function goDuplicateWeek() {
    navigate(plansTab, { state: DUPLICATE_WEEK_STATE });
  }

  const menuItems: ActionMenuItem[] = [
    { id: 'duplicate-week', label: traineeText.duplicateLastWeek, onSelect: goDuplicateWeek },
    { id: 'ai', label: aiText.training.title, onSelect: () => setOpenSheet('ai') },
    ...(isPublished
      ? [{ id: 'unpublish', label: copy.unpublish, disabled: plan.locked || isBusy, onSelect: handleUnpublish }]
      : [{ id: 'save', label: copy.saveDraft, disabled: !isDirty || isBusy || saveStatus === 'saving', onSelect: () => void save() }]),
    { id: 'clear', label: copy.clearWeek, disabled: workouts.length === 0, onSelect: handleClearWeek },
    { id: 'delete', label: isStandaloneDraft ? flowText.deleteAction : copy.delete, danger: true, disabled: plan.locked || isBusy, onSelect: () => void handleDelete() },
  ];

  return (
    <div className={block ? `plan-editor ${weekColorClass(block.week)}` : 'plan-editor'}>
      <Link className="plan-back" to={plansTab}>
        {fill(copy.backToName, { name: traineeName })}
      </Link>

      <BuilderHeader
        traineeId={traineeId}
        traineeName={traineeName}
        currentWeekStart={currentWeekStart}
        plan={plan}
        saveStatus={saveStatus}
        isDirty={isDirty}
        isBusy={isBusy}
        menuItems={menuItems}
        onSave={() => void save()}
        onPublish={() => void handlePublish()}
        blockLabel={block ? fill(blockText.weekOf, { n: block.week, total: block.lengthWeeks }) : undefined}
        publishLabel={block ? fill(blockText.publishAll, { count: block.lengthWeeks }) : undefined}
      />

      <TraineeHighlights answers={traineeAnswers} traineeName={traineeName} />

      {block && (
        <>
          <BlockRibbon weeks={planBlock.weeks} selectedWeek={block.week} fill={planBlock.ribbonFill} onSelect={planBlock.goToWeek} />
          <BlockControls
            block={block}
            isBusy={planBlock.isBusy || isBusy}
            onLengthChange={planBlock.changeLength}
            onDeloadChange={planBlock.changeDeload}
            onCopyForward={planBlock.copyForward}
          />
        </>
      )}

      {/* Only what she must know: a published plan is live, so its changes wait for "Save changes". */}
      {(isPublished || plan.locked) && (
        <p className="plan-mode-note">
          {isPublished && copy.liveNote}
          {plan.locked && copy.lockedNote}
        </p>
      )}

      {(error || planIssues.length > 0) && (
        <div className="plan-errors" role="alert">
          {issues.length > 0 ? (
            <>
              <p className="plan-errors-title">{copy.notSaved}</p>
              {planIssues.length > 0 && (
                <ul className="plan-errors-list">
                  {planIssues.map((issue) => (
                    <li key={issue.message}>{issue.message}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="plan-errors-title">{error}</p>
          )}
        </div>
      )}

      {selected ? (
        <>
          <WorkoutTabs
            workouts={workouts}
            selectedKey={selected.key}
            issueKeys={issueKeys}
            panelId={panelId}
            onSelect={(key) => planWorkouts.select(workouts.find((workout) => workout.key === key))}
            onAddStrength={planWorkouts.addStrength}
            onAddCardio={planWorkouts.addCardio}
            onAddExternal={planWorkouts.addExternal}
            onAddFromBank={() => setOpenSheet('bank')}
            colorClassFor={colorClassFor}
          />
          <div ref={planWorkouts.panelRef} className={planWorkouts.leavingKey ? 'plan-workout-panel plan-workout-panel-leaving' : 'plan-workout-panel'} id={panelId} role="tabpanel" aria-labelledby={workoutTabId(selected.key)}>
            {/* Keyed by workout: another workout starts with its rows closed. A cardio workout has its own body. */}
            {selected.kind === 'external' ? (
              <ExternalWorkoutCard
                key={selected.key}
                workout={selected}
                index={selectedIndex}
                count={workouts.length}
                autoFocusTitle={selected.key === planWorkouts.addedKey}
                issues={weekIssues.filter((issue) => issue.workoutIndex === selectedIndex)}
                onChange={(next) => setWorkouts((current) => current.map((other) => (other.key === next.key ? next : other)))}
                onMove={(direction) => setWorkouts((current) => moveItem(current, selectedIndex, selectedIndex + direction))}
                onDuplicate={() => planWorkouts.duplicate(selectedIndex)}
                onRemove={() => planWorkouts.remove(selected)}
              />
            ) : selected.kind === 'cardio' ? (
              <CardioWorkoutCard
                key={selected.key}
                workout={selected}
                index={selectedIndex}
                count={workouts.length}
                autoFocusTitle={selected.key === planWorkouts.addedKey}
                issues={weekIssues.filter((issue) => issue.workoutIndex === selectedIndex)}
                onChange={(next) => setWorkouts((current) => current.map((other) => (other.key === next.key ? next : other)))}
                onMove={(direction) => setWorkouts((current) => moveItem(current, selectedIndex, selectedIndex + direction))}
                onDuplicate={() => planWorkouts.duplicate(selectedIndex)}
                onRemove={() => planWorkouts.remove(selected)}
              />
            ) : (
            <WorkoutCard
              key={selected.key}
              traineeId={traineeId}
              workout={selected}
              colorClass={colorClassFor(selectedIndex)}
              config={config}
              suggestions={suggestionsFor(selectedIndex)}
              index={selectedIndex}
              count={workouts.length}
              autoFocusTitle={selected.key === planWorkouts.addedKey}
              issues={weekIssues.filter((issue) => issue.workoutIndex === selectedIndex)}
              onChange={(next) => setWorkouts((current) => current.map((other) => (other.key === next.key ? next : other)))}
              onMove={(direction) => setWorkouts((current) => moveItem(current, selectedIndex, selectedIndex + direction))}
              onDuplicate={() => planWorkouts.duplicate(selectedIndex)}
              onRemove={() => planWorkouts.remove(selected)}
              onExerciseRemoved={(name) => showToast(fill(copy.toastRemoved, { name }))}
              onAddExercise={openLibrary}
              onSaveToBank={() => void handleSaveToBank()}
              block={
                block
                  ? {
                      chipFor: (exercise, exerciseIndex) => progressChipFor(planBlock.previousWeek, selectedIndex, exerciseIndex, exercise),
                      // The rule is set on the week that is copied forward (any week but the last).
                      showRule: block.week < block.lengthWeeks,
                    }
                  : undefined
              }
            />
            )}
          </div>
        </>
      ) : (
        <StartCards addFocusRef={planWorkouts.emptyFocusRef} onDuplicateWeek={goDuplicateWeek} onAiDraft={() => setOpenSheet('ai')} onFromScratch={planWorkouts.addStrength} onCardio={planWorkouts.addCardio} onFromBank={() => setOpenSheet('bank')} />
      )}

      <label className="plan-notes">
        <span className="plan-notes-label">{copy.planNotes}</span>
        <span className="plan-notes-hint">{copy.planNotesHint}</span>
        <textarea
          className="plan-notes-input"
          rows={2}
          dir="auto"
          value={draft.notes}
          onChange={(event) => {
            const notes = event.target.value;
            updateDraft((current) => ({ ...current, notes }));
          }}
        />
      </label>

      <LibrarySheet
        isOpen={openSheet === 'library' && selected !== undefined}
        onClose={() => setOpenSheet(null)}
        traineeId={traineeId}
        targetTitle={selected?.title ?? ''}
        targetSlot={librarySlot && selected?.workoutType ? { workoutType: selected.workoutType, slot: librarySlot } : undefined}
        onAdd={handleAddExercise}
      />
      <BankPickerSheet isOpen={openSheet === 'bank'} onClose={() => setOpenSheet(null)} onAdd={addFromBank} onNotice={showToast} />
      <AiDraftSheet
        isOpen={openSheet === 'ai'}
        onClose={() => setOpenSheet(null)}
        traineeId={traineeId}
        ai={ai}
        config={config}
        linkedRecommendationId={draft.aiRecommendationId}
        canApply={!isPublished && config !== null}
        onUseFullPlan={handleUseFullPlan}
        onUseSplitOnly={handleUseSplitOnly}
      />
      {/* One toast region: a pending "Undo" wins over a plain confirmation. */}
      <Toast message={undoMessage ?? toastMessage} action={undoMessage ? { label: appText.shell.undo, onPress: undo } : undefined} />
      <PublishModal
        flow={publishFlow}
        traineeName={traineeName}
        summary={publishSummary}
        onOpenProfile={() => {
          publishFlow.close();
          navigate(plansTab);
        }}
      >
        <SendNoteSection note={sendNote} />
      </PublishModal>
      <ConfirmDialog
        isOpen={isDeleteDraftAsked}
        title={fill(flowText.deleteTitle, { range: formatWeekSpan(plan.weekStartDate, language) })}
        text={flowText.deleteText}
        icon="trash"
        confirmLabel={flowText.deleteAction}
        confirmVariant="cherry"
        onConfirm={() => void confirmDeleteDraft()}
        cancelLabel={sharedText.common.cancel}
        onCancel={() => setIsDeleteDraftAsked(false)}
        busy={isBusy}
      />
    </div>
  );
}
