import { IconChevronRight, IconPencil } from '@tabler/icons-react';
import { fill, useCopy } from '@sistem/shared';
import { workoutCopy } from '../../copy';
import './LogSummaryCard.css';

interface LogSummaryCardProps {
  rating?: number;
  notes?: string;
  /** Opens the summary screen (rating, notes, photo). */
  onOpen: () => void;
}

/** "הוספת סיכום" as a card: a pen tile and "איך היה האימון?" — or her rating and notes, tap to edit. */
export function LogSummaryCard({ rating, notes, onOpen }: LogSummaryCardProps) {
  const copy = useCopy(workoutCopy);
  const hasSummary = rating !== undefined || Boolean(notes);
  return (
    <button type="button" className="log-summary-card" onClick={onOpen}>
      <span className="log-summary-icon" aria-hidden="true">
        <IconPencil size={18} stroke={2} />
      </span>
      <span className="log-summary-text">
        <span className="log-summary-title">{hasSummary ? copy.list.editSummary : copy.list.addSummary}</span>
        {hasSummary ? (
          <>
            {rating !== undefined && <span className="log-summary-line">{fill(copy.history.rating, { value: rating })}</span>}
            {notes && (
              <span className="log-summary-notes" dir="auto">
                {notes}
              </span>
            )}
          </>
        ) : (
          <span className="log-summary-line">{copy.log.summaryPlaceholder}</span>
        )}
      </span>
      <IconChevronRight className="log-summary-arrow flip-rtl" size={16} stroke={2.2} aria-hidden="true" />
    </button>
  );
}
