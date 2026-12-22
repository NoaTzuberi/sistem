import type { ReactNode } from 'react';
import { IconBarbell, IconCalendar, IconTrophy } from '@tabler/icons-react';
import type { ActivityColor } from '@sistem/shared';
import { fill, formatNumber, useCopy, useLanguage } from '@sistem/shared';
import { formatMonthName, type MonthKey } from '../../data/historyDisplay';
import { workoutCopy } from '../../copy';
import './HistorySummary.css';

interface HistorySummaryProps {
  total: number;
  inMonth: number;
  prs: number;
  /** The current month (her zone), for "In October". */
  month: MonthKey;
}

/** Three white cards: workouts in total (pink), this month (purple), personal records (orange) — icon, number, label. */
export function HistorySummary({ total, inMonth, prs, month }: HistorySummaryProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const stats: { id: string; value: number; label: string; color: ActivityColor; icon: ReactNode }[] = [
    { id: 'total', value: total, label: copy.history.total, color: 'pink', icon: <IconBarbell size={18} stroke={2} /> },
    { id: 'month', value: inMonth, label: fill(copy.history.inMonth, { month: formatMonthName(month, language) }), color: 'purple', icon: <IconCalendar size={18} stroke={2} /> },
    { id: 'prs', value: prs, label: copy.history.prs, color: 'orange', icon: <IconTrophy size={18} stroke={2} /> },
  ];
  return (
    <ul className="history-summary">
      {stats.map((stat) => (
        <li key={stat.id} className="history-summary-item" data-activity-color={stat.color}>
          <span className="history-summary-icon" aria-hidden="true">
            {stat.icon}
          </span>
          <bdi className="history-summary-value" dir="ltr">
            {formatNumber(stat.value, language)}
          </bdi>
          <span className="history-summary-label">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}
