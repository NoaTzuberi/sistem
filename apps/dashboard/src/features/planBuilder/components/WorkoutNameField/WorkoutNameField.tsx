import type { MouseEvent } from 'react';
import { useCopy } from '@sistem/shared';
import { planBuilderCopy } from '../../copy';
import { workoutNameSuggestions } from '../../data/workoutNameSuggestions';
import { WORKOUT_TITLE_MAX, useWorkoutTitle } from '../../hooks/useWorkoutTitle';
import type { DraftWorkout } from '../../types';
import './WorkoutNameField.css';

interface WorkoutNameFieldProps {
  workout: DraftWorkout;
  /** Its letter ("B"): an emptied name is saved as it; the field shows it as empty. */
  defaultTitle: string;
  /** A workout just added: the field takes the focus. */
  autoFocus?: boolean;
  onCommit: (title: string) => void;
}

// A chip press must not blur the field first (that would save the empty name before the chip's).
function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

/**
 * The workout's name (Dec 22): a clear soft field, empty with "שם האימון" until she names it, and while it
 * is empty, chips with names that fit the workout (its type, cardio, external). A chip fills the name in.
 */
export function WorkoutNameField({ workout, defaultTitle, autoFocus, onCommit }: WorkoutNameFieldProps) {
  const copy = useCopy(planBuilderCopy);
  const field = useWorkoutTitle({ title: workout.title, defaultTitle, autoFocus, onCommit });
  const suggestions = field.isEmpty ? workoutNameSuggestions(workout, copy.nameSuggestions) : [];

  return (
    <div className="workout-name">
      <input
        ref={field.inputRef}
        className="workout-name-input"
        type="text"
        dir="auto"
        aria-label={copy.workoutName}
        placeholder={copy.workoutName}
        maxLength={WORKOUT_TITLE_MAX}
        enterKeyHint="done"
        value={field.value}
        onChange={field.onChange}
        onBlur={field.onBlur}
        onKeyDown={field.onKeyDown}
      />
      {suggestions.length > 0 && (
        <div className="workout-name-chips" role="group" aria-label={copy.workoutName}>
          {suggestions.map((name) => (
            <button key={name} type="button" className="workout-name-chip" onMouseDown={keepFocus} onClick={() => field.pick(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
