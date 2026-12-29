import { useEffect, useState } from 'react';
import { bankLevelLabel, formatPlural, useCopy, useLanguage } from '@sistem/shared';
import type { BankLevel } from '@sistem/types';
import { SideSheet } from '../../../../components/common/SideSheet/SideSheet';
import type { BankFilters, DurationFilter } from '../../data/bankFilters';
import { workoutBankCopy } from '../../copy';
import './BankFilterSheet.css';

interface BankFilterSheetProps {
  isOpen: boolean;
  filters: Pick<BankFilters, 'level' | 'duration'>;
  /** How many workouts the choice would show. */
  countFor: (patch: Pick<BankFilters, 'level' | 'duration'>) => number;
  onApply: (patch: Pick<BankFilters, 'level' | 'duration'>) => void;
  onClose: () => void;
}

const LEVELS: (BankLevel | 'all')[] = ['all', 'beginner', 'experienced'];
const DURATIONS: DurationFilter[] = ['all', 'short', 'medium', 'long'];

/** "רמה ומשך": the level and the length, chosen together and shown on "הצגת N אימונים". */
export function BankFilterSheet({ isOpen, filters, countFor, onApply, onClose }: BankFilterSheetProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const [draft, setDraft] = useState(filters);
  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen, filters]);
  const count = countFor(draft);

  return (
    <SideSheet
      isOpen={isOpen}
      onClose={onClose}
      title={copy.filterTitle}
      className="bank-filter-sheet"
      footer={
        <div className="bank-filter-foot">
          <button className="bank-filter-clear" type="button" onClick={() => setDraft({ level: 'all', duration: 'all' })}>
            {copy.clearFilters}
          </button>
          <button
            className="bank-filter-apply"
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {formatPlural(language, copy.showResults, count)}
          </button>
        </div>
      }
    >
      <fieldset className="bank-filter-group">
        <legend className="bank-filter-legend">{copy.levelTitle}</legend>
        <div className="bank-filter-chips">
          {LEVELS.map((level) => (
            <button key={level} className="bank-filter-chip" type="button" aria-pressed={draft.level === level} onClick={() => setDraft({ ...draft, level })}>
              {level === 'all' ? copy.levelAll : bankLevelLabel(level, language)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="bank-filter-group">
        <legend className="bank-filter-legend">{copy.durationTitle}</legend>
        <div className="bank-filter-chips">
          {DURATIONS.map((duration) => (
            <button key={duration} className="bank-filter-chip" type="button" aria-pressed={draft.duration === duration} onClick={() => setDraft({ ...draft, duration })}>
              {copy.durations[duration]}
            </button>
          ))}
        </div>
      </fieldset>
    </SideSheet>
  );
}
