import { useId } from 'react';
import { bodyIconForWorkout, dayNames, useCopy, useLanguage, workoutTypeLabel } from '@sistem/shared';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import type { TrainingConfig, WorkoutTypeConfig } from '@sistem/types';
import { ActionMenu } from '../../../../components/common/ActionMenu/ActionMenu';
import { Icon } from '../../../../components/common/Icon/Icon';
import type { ActionMenuItem } from '../../../../components/common/ActionMenu/ActionMenu';
import { estimateWorkoutMinutes, workoutSetCount } from '../../data/planStats';
import { WorkoutNameField } from '../WorkoutNameField/WorkoutNameField';
import type { DraftWorkout } from '../../types';
import { planBuilderCopy } from '../../copy';
import './WorkoutHero.css';

interface WorkoutHeroProps {
  workout: DraftWorkout;
  /** The coach's workout types (null while loading). */
  config: TrainingConfig | null;
  /** This workout's type in her config; undefined for a free workout or a type she removed. */
  type: WorkoutTypeConfig | undefined;
  /** Its letter marker (A, B, C …); the name is the title. */
  letter?: string;
  /** Its letter ("B"): an emptied name is saved as it (the field then shows empty). */
  defaultTitle: string;
  /** A workout just added: the name field takes the focus. */
  autoFocusTitle?: boolean;
  /** The muscle groups the workout already covers (its slots that have exercises). */
  coveredGroups: string[];
  /** The band's "⋯": move, duplicate, delete. */
  menuItems: ActionMenuItem[];
  /** The small "×" next to the "⋯": deletes this workout only (never the plan). */
  onDelete: () => void;
  /** Its accessible name and tooltip: "Delete <workout name>". */
  deleteLabel: string;
  onChange: (workout: DraftWorkout) => void;
  /** Omitted for a cardio workout: it has no slot template, so no type select. */
  onTypeChange?: (typeId: string) => void;
  /** The three big numbers; omitted = a strength workout's (exercises / sets / minutes). */
  stats?: HeroStat[];
  /** "שמירה לבנק שלי" (strength workouts). */
  onSaveToBank?: () => void;
}

export interface HeroStat {
  id: string;
  label: string;
  value: string;
}

/**
 * The top of the selected workout: a soft cloud in the workout's own color, with its title, its
 * day / type / note chips, and the workout in three big numbers.
 */
export function WorkoutHero({ workout, config, type, letter, defaultTitle, autoFocusTitle, coveredGroups, menuItems, onDelete, deleteLabel, onChange, onTypeChange, stats, onSaveToBank }: WorkoutHeroProps) {
  const language = useLanguage();
  const copy = useCopy(planBuilderCopy);
  // THIS workout's note, always in view inside the workout (Dec 22: a note behind a chip, next to the
  // plan-wide box below, read as "one note copied to every workout").
  const notesId = useId();
  // Its body-region icon when its type is known (a bank or typed workout, cardio's pulse).
  const bodyIcon = bodyIconForWorkout(workout);

  return (
    <div className="workout-hero">
      {/* The cloud has its own clipped layer, so the band itself can let its menu hang past its edge. */}
      <div className="workout-hero-cloud" aria-hidden="true" />

      <div className="workout-hero-top">
        {/* The workout's icon tile in its color (its letter is on its tab). */}
        <span className="workout-hero-icon" aria-hidden="true" data-letter={letter}>
          {bodyIcon ? <BodyIcon name={bodyIcon} size="lg" /> : <Icon name={workout.kind === 'external' ? 'calendar' : 'dumbbell'} />}
        </span>
        <WorkoutNameField workout={workout} defaultTitle={defaultTitle} autoFocus={autoFocusTitle} onCommit={(title) => onChange({ ...workout, title })} />
        {onSaveToBank && (
          <button className="workout-hero-save" type="button" onClick={onSaveToBank}>
            <Icon name="bookmark" size="sm" />
            <span className="workout-hero-save-text">{copy.bank.saveToBank}</span>
          </button>
        )}
        <button className="workout-hero-delete" type="button" aria-label={deleteLabel} title={deleteLabel} onClick={onDelete}>
          <Icon name="close" className="workout-hero-delete-icon" />
        </button>
        <ActionMenu label={copy.workoutActions} variant="ghost" items={menuItems} />
      </div>

      <div className="workout-hero-chips">
        <label className="hero-chip hero-chip-select">
          <span className="visually-hidden">{copy.day}</span>
          <select
            className="hero-select"
            value={workout.dayOfWeek ?? ''}
            onChange={(event) => onChange({ ...workout, dayOfWeek: event.target.value === '' ? undefined : Number(event.target.value) })}
          >
            <option value="">{copy.noDay}</option>
            {dayNames(language).map((label, day) => (
              <option key={label} value={day}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {workout.bankTemplateId && (
          <span className="hero-chip hero-chip-bank">
            <Icon name="copy" size="sm" />
            {copy.bank.fromBank}
          </span>
        )}
        {onTypeChange && (
          <label className="hero-chip hero-chip-select">
            <span className="visually-hidden">{copy.workoutType}</span>
            <select className="hero-select" value={workout.workoutType ?? ''} onChange={(event) => onTypeChange(event.target.value)}>
              <option value="">{workoutTypeLabel(undefined, language)}</option>
              {/* A type her config no longer has stays selectable until she changes it. */}
              {workout.workoutType && !type && <option value={workout.workoutType}>{workoutTypeLabel(workout.workoutType, language)}</option>}
              {config?.workoutTypes.map((option) => (
                <option key={option.id} value={option.id}>
                  {workoutTypeLabel(option, language)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="workout-hero-note">
        <label className="workout-hero-note-label" htmlFor={notesId}>
          {copy.workoutNoteLabel}
        </label>
        <textarea
          id={notesId}
          className="workout-hero-notes"
          rows={2}
          dir="auto"
          placeholder={copy.workoutNoteHint}
          value={workout.notes}
          onChange={(event) => onChange({ ...workout, notes: event.target.value })}
        />
      </div>

      <div className="workout-hero-stats">
        <dl className="hero-stats">
          {stats ? (
            stats.map((stat) => (
              <div key={stat.id} className="hero-stat">
                <dt>{stat.label}</dt>
                <dd dir="ltr">{stat.value}</dd>
              </div>
            ))
          ) : (
            <>
              <div className="hero-stat">
                <dt>{copy.statExercises}</dt>
                <dd>{workout.exercises.length}</dd>
              </div>
              <div className="hero-stat">
                <dt>{copy.sets}</dt>
                <dd>{workoutSetCount(workout)}</dd>
              </div>
              <div className="hero-stat">
                <dt>{copy.statMinutes}</dt>
                {/* "~32": the sign stays in front of the number in Hebrew too. */}
                <dd dir="ltr">~{estimateWorkoutMinutes(workout)}</dd>
              </div>
            </>
          )}
        </dl>
        {coveredGroups.length > 0 && (
          <ul className="hero-groups">
            {coveredGroups.map((group) => (
              <li key={group} className="hero-group">
                {group}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
