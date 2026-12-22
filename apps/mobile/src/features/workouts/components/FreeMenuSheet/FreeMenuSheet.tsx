import type { ReactNode } from 'react';
import { IconChevronRight } from '@tabler/icons-react';
import { useCopy } from '@sistem/shared';
import { BottomSheet } from '../../../../components/common/BottomSheet/BottomSheet';
import { activitiesCopy } from '../../../activities/copy';
import { ActivityBadge } from '../../../activities/components/ActivityBadge/ActivityBadge';
import { FREE_MENU_ICONS } from '../../../activities/data/activityIcons';
import type { ActivityColor } from '../../../activities/data/activityTypes';
import type { FreeMenuOption } from '../../hooks/useFreeMenu';
import { workoutCopy } from '../../copy';
import './FreeMenuSheet.css';

interface FreeMenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onPick: (option: FreeMenuOption) => void;
}

/**
 * "אימון חופשי" (docs/design/trainee-activities.html, screen 1): four colored cards, 2×2 — free strength, the
 * interval timer, a free run, her own recurring / one-time workout.
 */
export function FreeMenuSheet({ isOpen, onClose, onPick }: FreeMenuSheetProps) {
  const copy = useCopy(workoutCopy);
  const activityText = useCopy(activitiesCopy);
  const options: { id: FreeMenuOption; label: string; hint: string; color: ActivityColor; icon: ReactNode }[] = [
    { id: 'strength', label: copy.freeMenu.strength, hint: copy.freeMenu.strengthHint, color: 'pink', icon: FREE_MENU_ICONS.strength },
    { id: 'timer', label: copy.freeMenu.timer, hint: copy.freeMenu.timerHint, color: 'purple', icon: FREE_MENU_ICONS.timer },
    { id: 'run', label: copy.freeMenu.run, hint: copy.freeMenu.runHint, color: 'orange', icon: FREE_MENU_ICONS.run },
    { id: 'activity', label: activityText.freeMenuOption, hint: copy.freeMenu.activityHint, color: 'blue', icon: FREE_MENU_ICONS.activity },
  ];

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} labelledBy="free-menu-title">
      <h2 className="free-menu-title display-title" id="free-menu-title">
        {copy.screen.freeWorkout}
      </h2>
      <p className="free-menu-subtitle">{copy.freeMenu.subtitle}</p>
      <ul className="free-menu-cards">
        {options.map((option) => (
          <li key={option.id} className="free-menu-item">
            <button type="button" className="free-menu-card" data-activity-color={option.color} onClick={() => onPick(option.id)}>
              <ActivityBadge icon={option.icon} />
              <span className="free-menu-arrow" aria-hidden="true">
                <IconChevronRight size={14} stroke={2.4} className="flip-rtl" />
              </span>
              <span className="free-menu-card-name display-title">{keepHyphenTogether(option.label)}</span>
              <span className="free-menu-card-hint">{option.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}

/** "חד-פעמי" never breaks at its hyphen (a word joiner after it); a narrow card would leave "-חד" alone on a line. */
function keepHyphenTogether(text: string): string {
  return text.replace(/-(?=\S)/g, '-\u2060');
}
