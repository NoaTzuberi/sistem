import type { PlanIssue } from '@sistem/types';
import { fill, useCopy } from '@sistem/shared';
import type { DraftWorkout } from '../../types';
import { workoutLetter } from '../../data/workoutLetters';
import { WorkoutHero } from '../WorkoutHero/WorkoutHero';
import { planBuilderCopy } from '../../copy';
import './ExternalWorkoutCard.css';

interface ExternalWorkoutCardProps {
  workout: DraftWorkout;
  index: number;
  count: number;
  /** A workout just added: its name field takes the focus. */
  autoFocusTitle?: boolean;
  /** Problems the server reported for this workout. */
  issues: PlanIssue[];
  onChange: (workout: DraftWorkout) => void;
  onMove: (direction: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

/**
 * An external workout (Dec 22): the same hero as any workout (name, day, note, ⋯ menu) and nothing else —
 * no exercises. The trainee sees its name, day and note and marks it done.
 */
export function ExternalWorkoutCard({ workout, index, count, autoFocusTitle, issues, onChange, onMove, onDuplicate, onRemove }: ExternalWorkoutCardProps) {
  const copy = useCopy(planBuilderCopy);
  const letter = workoutLetter(index);
  const title = workout.title.trim() || letter;

  return (
    <section className="workout-card external-workout-card workout-kind-external" aria-label={title}>
      <WorkoutHero
        workout={workout}
        config={null}
        type={undefined}
        letter={letter}
        autoFocusTitle={autoFocusTitle}
        defaultTitle={letter}
        titleHint={copy.external.titleHint}
        coveredGroups={[]}
        menuItems={[
          { id: 'up', label: fill(copy.moveUpNamed, { name: title }), disabled: index === 0, onSelect: () => onMove(-1) },
          { id: 'down', label: fill(copy.moveDownNamed, { name: title }), disabled: index === count - 1, onSelect: () => onMove(1) },
          { id: 'duplicate', label: copy.duplicate, onSelect: onDuplicate },
          { id: 'delete', label: copy.deleteWorkout, danger: true, onSelect: onRemove },
        ]}
        onDelete={onRemove}
        deleteLabel={fill(copy.deleteWorkoutNamed, { name: title })}
        stats={[]}
        onChange={onChange}
      />
      <p className="external-workout-explain">{copy.external.explain}</p>
      {issues.length > 0 && (
        <ul className="external-workout-issues">
          {issues.map((issue) => (
            <li key={issue.message} role="alert">
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
