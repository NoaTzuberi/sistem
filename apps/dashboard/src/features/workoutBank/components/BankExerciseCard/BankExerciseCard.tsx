import { describePrescription, fill, useCopy, useLanguage } from '@sistem/shared';
import type { PlanExercise } from '@sistem/types';
import { Icon } from '../../../../components/common/Icon/Icon';
import { workoutBankCopy } from '../../copy';
import './BankExerciseCard.css';

interface BankExerciseCardProps {
  exercise: PlanExercise;
  number: string;
}

/** One exercise as a soft card: number, her Hebrew name (the library's English under it), ONE prescription row, "או: …", the tip. */
export function BankExerciseCard({ exercise, number }: BankExerciseCardProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const english = exercise.exercise?.name;
  const name = exercise.label ?? english ?? '';
  const parts = describePrescription(exercise, language);

  return (
    <li className="bank-exercise">
      <span className="bank-exercise-number">{number}</span>
      <div className="bank-exercise-main">
        <b className="bank-exercise-name" dir="auto">
          {name}
        </b>
        {exercise.label && english && (
          <div className="bank-exercise-english">
            <bdi dir="ltr">{english}</bdi>
          </div>
        )}
        <div className="bank-exercise-rx">
          {parts.map((part) => (
            <span key={`${part.before ?? ''}${part.value}${part.after ?? ''}`} className="bank-exercise-chip">
              {part.before}
              <b className="bank-exercise-value">{part.value}</b>
              {part.after}
              {part.note && (
                <span className="bank-exercise-note" dir="auto">
                  {part.note}
                </span>
              )}
            </span>
          ))}
        </div>
        {exercise.alternatives?.map((alternative) => (
          <span key={alternative.exerciseId} className="bank-exercise-alt">
            <Icon name="alternate" size="sm" />
            <bdi>{fill(copy.alternative, { name: alternative.label ?? alternative.exercise?.name ?? '' })}</bdi>
          </span>
        ))}
        {exercise.notes && (
          <p className="bank-exercise-tip">
            <Icon name="info" size="sm" />
            <span dir="auto">{exercise.notes}</span>
          </p>
        )}
      </div>
    </li>
  );
}
