import { useMemo, useState } from 'react';
import { fill, searchByText, useCopy, useLoad } from '@sistem/shared';
import { listTrainees } from '../../../../services/coach/coachService';
import { Icon } from '../../../../components/common/Icon/Icon';
import { SideSheet } from '../../../../components/common/SideSheet/SideSheet';
import { StateLine } from '../../../../components/common/StateLine/StateLine';
import { workoutBankCopy } from '../../copy';
import './BankTraineeSheet.css';

interface BankTraineeSheetProps {
  isOpen: boolean;
  workoutName: string;
  onClose: () => void;
  onPick: (traineeId: string) => void;
}

/** "לאיזו מתאמנת להוסיף?" — then her new-plan flow opens and the builder adds the workout. */
export function BankTraineeSheet({ isOpen, workoutName, onClose, onPick }: BankTraineeSheetProps) {
  const copy = useCopy(workoutBankCopy);
  const { data, error, reload } = useLoad(listTrainees, copy.traineesError);
  const [query, setQuery] = useState('');
  const trainees = useMemo(() => searchByText(data?.items ?? [], query, (trainee) => trainee.name), [data, query]);

  return (
    <SideSheet isOpen={isOpen} onClose={onClose} title={copy.pickTrainee} subtitle={fill(copy.pickTraineeFrom, { name: workoutName })}>
      <label className="bank-trainee-search">
        <Icon name="search" size="sm" />
        <span className="visually-hidden">{copy.pickSearch}</span>
        <input
          className="bank-trainee-input"
          type="search"
          dir="auto"
          placeholder={copy.pickSearch}
          value={query}
          data-autofocus
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {!data && <StateLine error={error} onRetry={reload} />}
      {data && trainees.length === 0 && <p className="bank-trainee-empty">{copy.pickEmpty}</p>}
      {data && trainees.length > 0 && (
        <ul className="bank-trainee-list">
          {trainees.map((trainee) => (
            <li key={trainee.id}>
              <button className="bank-trainee-item" type="button" onClick={() => onPick(trainee.id)}>
                <bdi className="bank-trainee-name">{trainee.name}</bdi>
                <Icon name="chevron" size="sm" flip />
              </button>
            </li>
          ))}
        </ul>
      )}
    </SideSheet>
  );
}
