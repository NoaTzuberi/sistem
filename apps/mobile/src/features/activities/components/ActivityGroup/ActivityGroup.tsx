import type { ReactNode } from 'react';
import './ActivityGroup.css';

interface ActivityGroupProps {
  /** The label above the card ("פרטים", "זמן האימון"…). */
  label: string;
  /** Its id, for the rows / chips the label names. */
  labelId?: string;
  children: ReactNode;
}

/**
 * One white card of the details step, like a grouped settings list: a label above, the rows inside with a thin divider
 * between them (field rows, the duration / day chips, the one-time / recurring switch).
 */
export function ActivityGroup({ label, labelId, children }: ActivityGroupProps) {
  return (
    <section className="activity-group" aria-labelledby={labelId}>
      <h3 className="activity-group-label" id={labelId}>
        {label}
      </h3>
      <div className="activity-group-card">{children}</div>
    </section>
  );
}
