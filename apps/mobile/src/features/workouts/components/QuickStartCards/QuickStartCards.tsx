import type { ReactNode } from 'react';
import { IconChevronRight } from '@tabler/icons-react';
import { useCopy } from '@sistem/shared';
import type { ActivityColor } from '@sistem/shared';
import { ActivityBadge } from '../../../activities/components/ActivityBadge/ActivityBadge';
import { FREE_MENU_ICONS } from '../../../activities/data/activityIcons';
import { workoutCopy } from '../../copy';
import './QuickStartCards.css';

interface QuickStartCardsProps {
  onStrength: () => void;
  onActivity: () => void;
  onRun: () => void;
}

/**
 * The empty week's three ways to move (the free-workout sheet's cards): free strength (pink, full width), her own
 * recurring workout (blue) and a free run (orange) side by side — stacked on a narrow screen.
 */
export function QuickStartCards({ onStrength, onActivity, onRun }: QuickStartCardsProps) {
  const copy = useCopy(workoutCopy).emptyWeek;
  const cards: { id: string; title: string; sub: string; color: ActivityColor; icon: ReactNode; onClick: () => void }[] = [
    { id: 'strength', title: copy.strengthTitle, sub: copy.strengthSub, color: 'pink', icon: FREE_MENU_ICONS.strength, onClick: onStrength },
    { id: 'activity', title: copy.activityTitle, sub: copy.activitySub, color: 'blue', icon: FREE_MENU_ICONS.activity, onClick: onActivity },
    { id: 'run', title: copy.runTitle, sub: copy.runSub, color: 'orange', icon: FREE_MENU_ICONS.run, onClick: onRun },
  ];
  return (
    <ul className="quick-start" aria-label={copy.actionsLabel}>
      {cards.map((card) => (
        <li key={card.id} className="quick-start-item" data-card={card.id}>
          <button type="button" className="quick-start-card" data-activity-color={card.color} onClick={card.onClick}>
            <ActivityBadge icon={card.icon} />
            <span className="quick-start-arrow" aria-hidden="true">
              <IconChevronRight size={14} stroke={2.4} className="flip-rtl" />
            </span>
            <span className="quick-start-text">
              <span className="quick-start-title display-title">{card.title}</span>
              <span className="quick-start-sub">{card.sub}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
