import { useCopy } from '@sistem/shared';
import type { BankScope } from '../../hooks/useWorkoutBank';
import { workoutBankCopy } from '../../copy';
import './BankSectionSwitch.css';

interface BankSectionSwitchProps {
  scope: BankScope;
  counts: { system: number; mine: number } | undefined;
  onChange: (scope: BankScope) => void;
}

/** "של Sistem" / "שלי", each with its count. */
export function BankSectionSwitch({ scope, counts, onChange }: BankSectionSwitchProps) {
  const copy = useCopy(workoutBankCopy);
  const sections: BankScope[] = ['system', 'mine'];
  return (
    <div className="bank-sections" role="group" aria-label={copy.sectionsLabel}>
      {sections.map((id) => (
        <button key={id} className="bank-section" type="button" aria-pressed={scope === id} onClick={() => onChange(id)}>
          {copy.sections[id]}
          {counts && <bdi className="bank-section-count">{counts[id]}</bdi>}
        </button>
      ))}
    </div>
  );
}
