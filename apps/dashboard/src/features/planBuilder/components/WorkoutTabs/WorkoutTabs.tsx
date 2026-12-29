import { bodyIconForWorkout, cardioMinutesLabel, cardioTotals, dayName, fill, useCopy, useLanguage } from '@sistem/shared';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import { Icon } from '../../../../components/common/Icon/Icon';
import { workoutSetCount } from '../../data/planStats';
import { workoutTabId } from '../../data/workoutTabs';
import { useTabListKeys } from '../../hooks/useTabListKeys';
import type { DraftWorkout } from '../../types';
import { AddWorkoutMenu } from '../AddWorkoutMenu/AddWorkoutMenu';
import { planBuilderCopy } from '../../copy';
import './WorkoutTabs.css';
import { workoutLetter } from '../../data/workoutLetters';

interface WorkoutTabsProps {
  workouts: DraftWorkout[];
  selectedKey: string | undefined;
  /** Workouts (by key) the server reported a problem in. */
  issueKeys: ReadonlySet<string>;
  /** The id of the panel the selected tab controls. */
  panelId: string;
  onSelect: (workoutKey: string) => void;
  onAddStrength: () => void;
  onAddCardio: () => void;
  onAddExternal: () => void;
  onAddFromBank: () => void;
  /** Each workout's color class (its own identity color; the week's in a multi-week plan). */
  colorClassFor: (index: number) => string;
}

/**
 * The week's workouts in plan order, one pill each, in the week's color (pink in a weekly plan; a
 * cardio workout adds a small pulse icon and its minutes); the selected one is tinted. Switching is
 * instant — it is used all the time. A workout's day is only a label here; it is chosen inside it.
 */
export function WorkoutTabs({ workouts, selectedKey, issueKeys, panelId, onSelect, onAddStrength, onAddCardio, onAddExternal, onAddFromBank, colorClassFor }: WorkoutTabsProps) {
  const language = useLanguage();
  const copy = useCopy(planBuilderCopy);
  const handleKeyDown = useTabListKeys();

  return (
    <div className="workout-tabs">
      <div className="workout-tabs-list" role="tablist" aria-label={copy.workoutsOfWeek} aria-orientation="horizontal" onKeyDown={handleKeyDown}>
        {workouts.map((workout, index) => {
          const isSelected = workout.key === selectedKey;
          const isCardio = workout.kind === 'cardio' && workout.cardio !== undefined;
          const isExternal = workout.kind === 'external';
          const bodyIcon = bodyIconForWorkout(workout);
          const counts = isExternal
            ? copy.external.tabMeta
            : isCardio && workout.cardio
              ? cardioMinutesLabel(cardioTotals(workout.cardio.steps).totalSec, language)
              : fill(copy.dayCounts, { exercises: workout.exercises.length, sets: workoutSetCount(workout) });
          return (
            <button
              key={workout.key}
              id={workoutTabId(workout.key)}
              className={`workout-tab ${colorClassFor(index)}`}
              type="button"
              role="tab"
              data-selects=""
              aria-selected={isSelected}
              aria-controls={isSelected ? panelId : undefined}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(workout.key)}
            >
              {/* Its body-region icon when its type is known (a bank or typed workout), else its letter. */}
              <span className="workout-tab-dot" aria-hidden="true">
                {bodyIcon ? <BodyIcon name={bodyIcon} /> : workoutLetter(index)}
              </span>
              <span className="workout-tab-text">
                <bdi className="workout-tab-name">{workout.title.trim() || workoutLetter(index)}</bdi>
                <span className="workout-tab-meta">
                  {isCardio && <Icon name="pulse" size="sm" className="workout-tab-kind" />}
                  {isExternal && <Icon name="calendar" size="sm" className="workout-tab-kind" />}
                  {workout.dayOfWeek !== undefined ? `${dayName(workout.dayOfWeek, language)} · ${counts}` : counts}
                  {issueKeys.has(workout.key) && <span className="workout-tab-alert"> · {copy.workoutHasIssues}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <AddWorkoutMenu onAddStrength={onAddStrength} onAddCardio={onAddCardio} onAddExternal={onAddExternal} onAddFromBank={onAddFromBank} />
    </div>
  );
}
