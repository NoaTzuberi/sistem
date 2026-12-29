import { bankHomeEquipmentLabel, bankLocationLabel, useCopy, useLanguage } from '@sistem/shared';
import type { BankHomeEquipment, BankLocation } from '@sistem/types';
import { Icon } from '../../../../components/common/Icon/Icon';
import { LOCATION_FILTERS } from '../../data/bankTones';
import { workoutBankCopy } from '../../copy';
import '../../bankTones.css';
import './BankLocationTiles.css';

interface BankLocationTilesProps {
  location: BankLocation | 'all';
  homeEquipment: BankHomeEquipment | null;
  counts: Record<BankLocation | 'all', number>;
  onLocation: (location: BankLocation | 'all') => void;
  onHomeEquipment: (homeEquipment: BankHomeEquipment) => void;
}

const HOME_OPTIONS: { id: BankHomeEquipment; icon: 'bodyweight' | 'eqBand' }[] = [
  { id: 'none', icon: 'bodyweight' },
  { id: 'home_gear', icon: 'eqBand' },
];

/** Three big tiles (הכול / חדר כושר / בית) with counts; "בית" opens its second row. */
export function BankLocationTiles({ location, homeEquipment, counts, onLocation, onHomeEquipment }: BankLocationTilesProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  return (
    <>
      <div className="bank-locations" role="group" aria-label={copy.locationLabel}>
        {LOCATION_FILTERS.map((tile) => (
          <button
            key={tile.id}
            className="bank-location"
            type="button"
            data-bank-tone={tile.tone}
            aria-pressed={location === tile.id}
            onClick={() => onLocation(tile.id)}
          >
            <span className="bank-location-icon">
              <Icon name={tile.icon} />
            </span>
            <b className="bank-location-name">{bankLocationLabel(tile.id, language)}</b>
            <span className="bank-location-count">{counts[tile.id]}</span>
          </button>
        ))}
      </div>
      {location === 'home' && (
        <div className="bank-home-row" role="group">
          {HOME_OPTIONS.map((option) => (
            <button
              key={option.id}
              className="bank-home-option"
              type="button"
              aria-pressed={homeEquipment === option.id}
              onClick={() => onHomeEquipment(option.id)}
            >
              <Icon name={option.icon} size="sm" />
              {bankHomeEquipmentLabel(option.id, language)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
