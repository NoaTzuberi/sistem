import { useEffect, useId, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Icon } from '../../../../components/common/Icon/Icon';
import { Select } from '../../../../components/common/Select/Select';
import { Switch } from '../../../../components/common/Switch/Switch';
import { PillButton } from '../../../../components/common/PillButton/PillButton';
import { fill, humanizeId, isolateLtr, useCopy, useLanguage, variantLabel } from '@sistem/shared';
import type { ExerciseFacts, PlanProgression } from '@sistem/types';
import type { ProgressChip } from '../../data/blockWeeks';
import { SUPERSET_LABELS } from '../../data/planDefaults';
import { isTimedExercise, swapToAlternative, toPerSetTargets, toSimpleTargets } from '../../planDraft';
import { exerciseValues } from '../../data/exerciseValues';
import type { DraftExercise } from '../../types';
import { ExerciseField } from '../ExerciseField/ExerciseField';
import { SetTargetsTable } from '../SetTargetsTable/SetTargetsTable';
import { VariantPanel } from '../VariantPanel/VariantPanel';
import './ExerciseRow.css';
import { planBuilderCopy } from '../../copy';

interface ExerciseRowProps {
  traineeId: string;
  exercise: DraftExercise;
  /** Open for editing — the workout keeps only one row open. */
  isExpanded: boolean;
  index: number;
  count: number;
  /** Problems the server reported for this exercise on the last save / publish. */
  issues: string[];
  /** Superset hint while editing. */
  warning?: string;
  onToggle: () => void;
  onChange: (exercise: DraftExercise) => void;
  /** Interval on / off — the workout applies it to the whole superset. */
  onIntervalChange: (interval: boolean) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  /** Desktop drag-to-reorder: the handle starts it, the workout card drops it. */
  drag?: {
    isDragging: boolean;
    isOver: boolean;
    onDragStart: (event: DragEvent<HTMLElement>) => void;
    onDragEnd: () => void;
    onDragOver: (event: DragEvent<HTMLElement>) => void;
    onDrop: (event: DragEvent<HTMLElement>) => void;
  };
  /**
   * Multi-week plans only: `chip` = what changed vs the week before ("+2.5 ק״ג ↑"); `showRule` = this
   * week is the one copied forward, so its rule shows on the row and can be changed in the editor.
   */
  block?: { chip: ProgressChip | null; showRule: boolean };
}

/**
 * One exercise as a card: a thumbnail, its name, and the big spec ("3 × 12–15", its rest under
 * it). The whole card is the toggle; open, it shows the fields and everything that changes or
 * removes the exercise.
 */
export function ExerciseRow({
  traineeId,
  exercise,
  isExpanded,
  index,
  count,
  issues,
  warning,
  onToggle,
  onChange,
  onIntervalChange,
  onMove,
  onRemove,
  drag,
  block,
}: ExerciseRowProps) {
  const copy = useCopy(planBuilderCopy);
  const language = useLanguage();
  const [showVariants, setShowVariants] = useState(false);
  const weightRef = useRef<HTMLInputElement>(null);
  const editId = useId();
  // Her own name (a bank workout) first; the library name goes under it.
  const name = exercise.label ?? exercise.facts?.name ?? copy.missingExercise;
  const alternative = exercise.alternatives?.[0];
  const values = exerciseValues(exercise, language, copy);
  const facts = exercise.facts
    ? [...exercise.facts.primaryMuscles, ...exercise.facts.equipment, exercise.facts.difficulty].map(humanizeId).join(' · ')
    : '';
  const isPerSet = exercise.setTargets !== null;
  const hasProblem = issues.length > 0;
  const blockText = copy.block;
  const ruleLabel = (rule: PlanProgression | undefined) =>
    rule === 'weight'
      ? fill(blockText.progressionWeight, { amount: isolateLtr('+2.5') })
      : rule === 'reps'
        ? fill(blockText.progressionReps, { amount: isolateLtr('+1') })
        : blockText.progressionNone;
  const chip = block?.chip;
  const chipText = !chip
    ? null
    : chip.kind === 'deload'
      ? fill(blockText.chipDeload, { amount: isolateLtr('−30%') })
      : fill(chip.kind === 'weight' ? blockText.chipWeight : blockText.chipReps, { amount: isolateLtr(`+${chip.amount}`) });
  // Under the name: the first muscle it works, and its weight when one is set.
  const underName = [
    exercise.facts?.primaryMuscles[0] ? humanizeId(exercise.facts.primaryMuscles[0]) : undefined,
    exercise.targetWeight !== undefined ? fill(copy.summaryWeight, { count: exercise.targetWeight }) : undefined,
  ].filter(Boolean);

  // Opening a row puts the cursor in its weight — the number that changes most from week to week.
  const wasExpanded = useRef(isExpanded);
  useEffect(() => {
    if (isExpanded && !wasExpanded.current) weightRef.current?.focus();
    wasExpanded.current = isExpanded;
  }, [isExpanded]);

  // Another variant of the same family: the targets, notes and slot stay; the server sees a new exercise id.
  function handleSwap(facts: ExerciseFacts) {
    onChange({ ...exercise, exerciseId: facts.id, facts });
  }

  function handleBackToSimple() {
    if (window.confirm(copy.backToSimpleConfirm)) {
      onChange(toSimpleTargets(exercise));
    }
  }

  return (
    <li
      className={['exercise-card', isExpanded && 'exercise-card-open', drag?.isDragging && 'exercise-card-dragging', drag?.isOver && 'exercise-card-drop']
        .filter(Boolean)
        .join(' ')}
      onDragOver={drag?.onDragOver}
      onDrop={drag?.onDrop}
    >
      <div className="exercise-row">
        {/* The handle drags the row (desktop); "↑ ↓" in the open row move it too. */}
        <span
          className="exercise-handle"
          draggable={Boolean(drag)}
          aria-hidden="true"
          onDragStart={drag?.onDragStart}
          onDragEnd={drag?.onDragEnd}
        >
          <Icon name="drag" size="sm" />
        </span>
        <div className="exercise-name-col">
          <button className="exercise-name-button" type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? editId : undefined} onClick={onToggle}>
            {exercise.supersetGroup && <span className="exercise-superset-letter">{exercise.supersetGroup}</span>}
            <bdi className="exercise-name">{name}</bdi>
          </button>
          {exercise.label && exercise.facts?.name && (
            <span className="exercise-english">
              <bdi dir="ltr">{exercise.facts.name}</bdi>
            </span>
          )}
          {underName.length > 0 && !exercise.label && (
            <span className="exercise-under">
              {/* Each part keeps its own direction (an English muscle id next to "22.5 ק״ג"). */}
              {underName.map((part, partIndex) => (
                <span key={part}>
                  {partIndex > 0 && ' · '}
                  <bdi>{part}</bdi>
                </span>
              ))}
            </span>
          )}
          {chipText && <span className="exercise-progress">{chipText}</span>}
          {block?.showRule && exercise.progression && <span className="exercise-progress-rule">{ruleLabel(exercise.progression)}</span>}
          {alternative && (
            <button className="exercise-swap" type="button" onClick={() => onChange(swapToAlternative(exercise, 0))}>
              <Icon name="alternate" size="sm" />
              <bdi>{fill(copy.bank.swap, { name: alternative.label ?? alternative.facts?.name ?? '' })}</bdi>
            </button>
          )}
        </div>
        <div className="exercise-values">
          {values.map((value) => (
            <span key={value.id} className="exercise-value">
              <small className="exercise-value-label">{value.label}</small>
              <b className="exercise-value-number">{value.text}</b>
            </span>
          ))}
        </div>
        <button className="exercise-more" type="button" aria-label={copy.bank.more} aria-expanded={isExpanded} aria-controls={isExpanded ? editId : undefined} onClick={onToggle}>
          <Icon name="more" size="sm" />
        </button>
      </div>

      {/* Problems show on the closed row too: she must not have to open every row to find one. */}
      {(hasProblem || warning) && (
        <ul className="exercise-problems">
          {issues.map((message) => (
            <li key={message} className="exercise-issue" role="alert">
              {message}
            </li>
          ))}
          {warning && !issues.includes(warning) && <li className="exercise-warning">{warning}</li>}
        </ul>
      )}

      {isExpanded && (
        <div className="exercise-editor" id={editId}>
          {facts && <p className="exercise-facts">{facts}</p>}

          {!isPerSet && (
            <div className="exercise-fields">
              <ExerciseField label={copy.sets} min={1} value={exercise.sets} onChange={(sets) => onChange({ ...exercise, sets })} />
              {exercise.mode === 'reps' ? (
                <ExerciseField
                  label={copy.reps}
                  min={1}
                  value={exercise.reps}
                  onChange={(reps) => onChange({ ...exercise, reps })}
                  range={{ label: copy.toOptional, value: exercise.repsMax, onChange: (repsMax) => onChange({ ...exercise, repsMax }) }}
                />
              ) : (
                <ExerciseField label={copy.seconds} min={1} value={exercise.durationSec} onChange={(durationSec) => onChange({ ...exercise, durationSec })} />
              )}
              <ExerciseField
                label={copy.weightKg}
                step={0.5}
                value={exercise.targetWeight}
                inputRef={weightRef}
                onChange={(targetWeight) => onChange({ ...exercise, targetWeight })}
              />
              <ExerciseField label={copy.restSec} value={exercise.restSec} onChange={(restSec) => onChange({ ...exercise, restSec })} />
            </div>
          )}

          {exercise.setTargets && (
            <SetTargetsTable targets={exercise.setTargets} onChange={(setTargets) => onChange({ ...exercise, setTargets })} />
          )}

          <div className="exercise-options">
            {!isPerSet && (
              <div className="exercise-mode" role="group" aria-label={copy.countBy}>
                <button className="exercise-mode-option" type="button" aria-pressed={exercise.mode === 'reps'} onClick={() => onChange({ ...exercise, mode: 'reps' })}>
                  {copy.reps}
                </button>
                <button className="exercise-mode-option" type="button" aria-pressed={exercise.mode === 'time'} onClick={() => onChange({ ...exercise, mode: 'time' })}>
                  {copy.time}
                </button>
              </div>
            )}

            <label className="exercise-superset">
              <span className="exercise-option-label">{copy.superset}</span>
              <Select
                className="exercise-superset-select"
                value={exercise.supersetGroup}
                onChange={(event) => onChange({ ...exercise, supersetGroup: event.target.value })}
              >
                <option value="">—</option>
                {SUPERSET_LABELS.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
                {/* A label from an older plan that is not in the list. */}
                {exercise.supersetGroup && !(SUPERSET_LABELS as readonly string[]).includes(exercise.supersetGroup) && (
                  <option value={exercise.supersetGroup}>{exercise.supersetGroup}</option>
                )}
              </Select>
            </label>

            {/* Multi-week plans: how it grows when this week is copied forward. */}
            {block?.showRule && (
              <label className="exercise-superset">
                <span className="exercise-option-label">{blockText.progressionLabel}</span>
                <Select
                  className="exercise-progression-select"
                  value={exercise.progression ?? ''}
                  onChange={(event) => onChange({ ...exercise, progression: (event.target.value || undefined) as PlanProgression | undefined })}
                >
                  <option value="">{ruleLabel(undefined)}</option>
                  <option value="weight">{ruleLabel('weight')}</option>
                  <option value="reps">{ruleLabel('reps')}</option>
                </Select>
              </label>
            )}

            {/* Shown for timed exercises (and to switch off a flag that no longer fits). */}
            {(isTimedExercise(exercise) || exercise.interval) && (
              <Switch
                className="exercise-interval"
                checked={exercise.interval}
                onChange={onIntervalChange}
                label={
                  <>
                    <span>{copy.interval}</span>{' '}
                    <span className="exercise-interval-hint">
                      {exercise.supersetGroup ? fill(copy.wholeSuperset, { group: exercise.supersetGroup }) : ''}
                      {copy.intervalHint}
                    </span>
                  </>
                }
              />
            )}

            <div className="exercise-options-end">
              {isPerSet ? (
                <PillButton size="sm" onClick={handleBackToSimple}>
                  {copy.backToSimple}
                </PillButton>
              ) : (
                <PillButton size="sm" onClick={() => onChange({ ...exercise, setTargets: toPerSetTargets(exercise) })}>
                  {copy.perSetTargets}
                </PillButton>
              )}
              <PillButton size="sm" aria-label={fill(copy.moveUpNamed, { name: name })} disabled={index === 0} onClick={() => onMove(-1)}>
                ↑
              </PillButton>
              <PillButton size="sm" aria-label={fill(copy.moveDownNamed, { name: name })} disabled={index === count - 1} onClick={() => onMove(1)}>
                ↓
              </PillButton>
            </div>
          </div>

          <label className="exercise-notes">
            <span className="exercise-option-label">{copy.notesLabel}</span>
            <textarea
              className="exercise-notes-input"
              rows={2}
              dir="auto"
              value={exercise.notes}
              onChange={(event) => onChange({ ...exercise, notes: event.target.value })}
            />
          </label>

          {showVariants && exercise.facts?.familyId && <VariantPanel traineeId={traineeId} facts={exercise.facts} onSwap={handleSwap} />}

          <div className="exercise-actions">
            <button className="exercise-text-button exercise-text-button-danger" type="button" onClick={onRemove}>
              {copy.removeExercise}
            </button>
            {exercise.facts?.familyId && (
              <button className="exercise-text-button exercise-text-button-accent" type="button" aria-expanded={showVariants} onClick={() => setShowVariants((open) => !open)}>
                {showVariants ? copy.hideVariants : `${copy.swapVariant} · ${variantLabel(exercise.facts.variant, language)}`}
              </button>
            )}
            <button className="exercise-text-button" type="button" onClick={onToggle}>
              {copy.done}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
