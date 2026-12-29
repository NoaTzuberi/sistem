import { bankSubcategoryLabel, bodyIconForSubcategory, useCopy, useLanguage } from '@sistem/shared';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import type { BankSubcategory } from '@sistem/types';
import { Icon } from '../../../../components/common/Icon/Icon';
import { TYPE_FILTERS } from '../../data/bankTones';
import { workoutBankCopy } from '../../copy';
import '../../bankTones.css';
import './BankTypeChips.css';

interface BankTypeChipsProps {
  type: BankSubcategory | 'all';
  /** Types with a workout in the chosen place ("הכול" is always offered). */
  available: Set<BankSubcategory>;
  onChange: (type: BankSubcategory | 'all') => void;
}

/** One scrolling row of type chips, each with its own color and icon tile. */
export function BankTypeChips({ type, available, onChange }: BankTypeChipsProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const types = TYPE_FILTERS.filter((filter) => filter.id === 'all' || available.has(filter.id) || filter.id === type);
  return (
    <div className="bank-types" role="group" aria-label={copy.typesLabel}>
      {types.map((filter) => (
        <button
          key={filter.id}
          className="bank-type"
          type="button"
          data-bank-tone={filter.tone}
          aria-pressed={type === filter.id}
          onClick={() => onChange(filter.id)}
        >
          <span className="bank-type-icon">
            <TypeIcon id={filter.id} />
          </span>
          {bankSubcategoryLabel(filter.id, language)}
        </button>
      ))}
    </div>
  );
}

function TypeIcon({ id }: { id: BankSubcategory | 'all' }) {
  const body = bodyIconForSubcategory(id);
  return body ? <BodyIcon name={body} size="sm" /> : <Icon name="grid" size="sm" />;
}
