import { useState } from 'react';
import { formatPlural, useCopy, useLanguage } from '@sistem/shared';
import { Icon } from '../../../../components/common/Icon/Icon';
import { StateLine } from '../../../../components/common/StateLine/StateLine';
import type { WorkoutBankState } from '../../hooks/useWorkoutBank';
import { BankCard } from '../BankCard/BankCard';
import { BankFilterSheet } from '../BankFilterSheet/BankFilterSheet';
import { BankLocationTiles } from '../BankLocationTiles/BankLocationTiles';
import { BankSectionSwitch } from '../BankSectionSwitch/BankSectionSwitch';
import { BankTypeChips } from '../BankTypeChips/BankTypeChips';
import { workoutBankCopy } from '../../copy';
import './BankBrowser.css';

interface BankBrowserProps {
  bank: WorkoutBankState;
  onOpen: (id: string) => void;
}

/** Everything under the bank's title: sections, location tiles, type chips, search + "רמה ומשך", the cards. */
export function BankBrowser({ bank, onOpen }: BankBrowserProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { filters } = bank;

  return (
    <div className="bank-browser">
      <BankSectionSwitch scope={bank.scope} counts={bank.sectionCounts} onChange={bank.setScope} />
      <BankLocationTiles
        location={filters.location}
        homeEquipment={filters.homeEquipment}
        counts={bank.counts}
        onLocation={bank.setLocation}
        onHomeEquipment={bank.setHomeEquipment}
      />
      <BankTypeChips type={filters.type} available={bank.availableTypes} onChange={bank.setType} />
      <div className="bank-tools">
        <label className="bank-search">
          <Icon name="search" size="sm" />
          <span className="visually-hidden">{copy.search}</span>
          <input
            className="bank-search-input"
            type="search"
            dir="auto"
            placeholder={copy.search}
            value={filters.query}
            onChange={(event) => bank.setQuery(event.target.value)}
          />
        </label>
        <button className="bank-filter-button" type="button" aria-haspopup="dialog" onClick={() => setIsFilterOpen(true)}>
          <Icon name="filter" size="sm" />
          {copy.levelAndTime}
          {bank.sheetFilters > 0 && (
            <b className="bank-filter-badge" aria-label={formatPlural(language, copy.filtersOn, bank.sheetFilters)}>
              {bank.sheetFilters}
            </b>
          )}
        </button>
      </div>

      {bank.isLoading || bank.error ? (
        <StateLine error={bank.error} onRetry={bank.reload} />
      ) : (
        <>
          <p className="bank-count">{formatPlural(language, copy.count, bank.visible.length)}</p>
          {bank.visible.length === 0 ? (
            <p className="bank-empty">{bank.scope === 'mine' && bank.items.length === 0 ? copy.emptyMine : copy.empty}</p>
          ) : (
            <div className="bank-grid">
              {bank.visible.map((item) => (
                <BankCard key={item.id} item={item} onOpen={onOpen} />
              ))}
            </div>
          )}
        </>
      )}

      <BankFilterSheet
        isOpen={isFilterOpen}
        filters={{ level: filters.level, duration: filters.duration }}
        countFor={bank.countFor}
        onApply={bank.setLevelAndDuration}
        onClose={() => setIsFilterOpen(false)}
      />
    </div>
  );
}
