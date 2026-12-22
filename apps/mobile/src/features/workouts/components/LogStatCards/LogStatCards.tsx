import type { ReactNode } from 'react';
import type { WorkoutLogStats } from '@sistem/types';
import type { ActivityColor } from '@sistem/shared';
import { formatDuration, formatNumber, formatVolume, useCopy, useLanguage } from '@sistem/shared';
import { IconBarbell, IconClock, IconStack2, IconTrophy } from '@tabler/icons-react';
import { workoutCopy } from '../../copy';
import './LogStatCards.css';

/** Numbers big (Barlow, left to right), the unit words small: '52 דק׳', '1,834 ק״ג'. */
function splitNumbers(text: string): ReactNode {
  return text.split(/(\d[\d.,]*)/).map((part, index) =>
    /\d/.test(part) ? (
      <bdi key={index} dir="ltr" className="log-stat-number">
        {part}
      </bdi>
    ) : (
      part.trim() && (
        <small key={index} className="log-stat-unit">
          {part}
        </small>
      )
    ),
  );
}

/**
 * The server's numbers as white cards riding up over the stage: duration (pink), total volume (purple), sets done
 * (orange) — and "records" (trophy, orange) only when this workout set one.
 */
export function LogStatCards({ stats }: { stats: WorkoutLogStats }) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const cards: { id: string; label: string; value: string; color: ActivityColor; icon: ReactNode }[] = [
    { id: 'duration', label: copy.summary.statDuration, value: formatDuration(stats.durationSec, language), color: 'pink', icon: <IconClock size={16} stroke={2} /> },
    { id: 'volume', label: copy.summary.statVolume, value: formatVolume(stats.totalVolume, language), color: 'purple', icon: <IconBarbell size={16} stroke={2} /> },
    { id: 'sets', label: copy.summary.statSets, value: formatNumber(stats.setsCompleted, language), color: 'orange', icon: <IconStack2 size={16} stroke={2} /> },
  ];
  if (stats.prCount > 0) {
    cards.push({ id: 'prs', label: copy.log.statPrs, value: formatNumber(stats.prCount, language), color: 'orange', icon: <IconTrophy size={16} stroke={2} /> });
  }
  return (
    <ul className="log-stats" data-count={cards.length}>
      {cards.map((card) => (
        <li key={card.id} className="log-stat" data-activity-color={card.color}>
          <span className="log-stat-icon" aria-hidden="true">
            {card.icon}
          </span>
          <span className="log-stat-value">{splitNumbers(card.value)}</span>
          <span className="log-stat-label">{card.label}</span>
        </li>
      ))}
    </ul>
  );
}
