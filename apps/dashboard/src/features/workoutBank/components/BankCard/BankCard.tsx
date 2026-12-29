import { bankEquipmentLabel, bankFocusLabel, bankLevelLabel, bankPlaceLabel, bodyIconForSubcategory, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import type { BankTemplateSummary } from '@sistem/types';
import { Icon } from '../../../../components/common/Icon/Icon';
import { EQUIPMENT_ICONS, typeTone } from '../../data/bankTones';
import { cardKicker, displayTitle } from '../../data/bankText';
import { workoutBankCopy } from '../../copy';
import '../../bankTones.css';
import './BankCard.css';

interface BankCardProps {
  item: BankTemplateSummary;
  onOpen: (id: string) => void;
}

/** A bank workout: its tile, kicker and title, big numbers, at most 2 tags, and where + with what. */
export function BankCard({ item, onOpen }: BankCardProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const shared = useCopy(sharedCopy);
  const tags = [bankLevelLabel(item.level, language), ...item.focus.slice(0, 1).map((focus) => bankFocusLabel(focus, language))];
  const equipment = item.equipment.filter((id) => id !== 'none');
  const kicker = cardKicker(item, language);

  return (
    <button className="bank-card" type="button" data-bank-tone={typeTone(item.subcategory)} onClick={() => onOpen(item.id)}>
      <span className="bank-card-head">
        <span className="bank-card-icon">
          <BodyIcon name={bodyIconForSubcategory(item.subcategory) ?? 'full'} size="lg" />
        </span>
        <span className="bank-card-titles">
          {kicker && (
            <span className="bank-card-kicker" dir="auto">
              {kicker}
            </span>
          )}
          <span className="bank-card-title" dir="auto">
            {displayTitle(item)}
          </span>
        </span>
      </span>
      <span className="bank-card-meta">
        <span className="bank-card-stat">
          <b className="bank-card-number">{item.exerciseCount}</b>
          {copy.stats.exercises}
        </span>
        {item.durationMin !== undefined && (
          <span className="bank-card-stat">
            <b className="bank-card-number">{item.durationMin}</b>
            {shared.bank.minutes}
          </span>
        )}
      </span>
      <span className="bank-card-tags">
        {tags.map((tag, index) => (
          <span key={tag} className={index === 0 ? 'bank-card-tag bank-card-tag-tone' : 'bank-card-tag'}>
            {tag}
          </span>
        ))}
        {item.status === 'draft' && <span className="bank-card-tag bank-card-tag-draft">{copy.draft}</span>}
      </span>
      <span className="bank-card-foot">
        <span className="bank-card-place">
          <Icon name={item.location === 'gym' ? 'gym' : 'home'} size="sm" />
          {bankPlaceLabel(item.location, item.homeEquipment, language)}
        </span>
        <span className="bank-card-equipment">
          {equipment.slice(0, 4).map((id) => (
            <span key={id} className="bank-card-eq" title={bankEquipmentLabel(id, language)}>
              <Icon name={EQUIPMENT_ICONS[id]} size="sm" />
              <span className="visually-hidden">{bankEquipmentLabel(id, language)}</span>
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}
