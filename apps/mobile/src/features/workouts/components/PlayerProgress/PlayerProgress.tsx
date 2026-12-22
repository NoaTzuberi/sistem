import type { CSSProperties } from 'react';
import './PlayerProgress.css';

export interface ProgressSegment {
  id: string;
  done: number;
  total: number;
}

interface PlayerProgressProps {
  /** One per exercise (a superset counts once). */
  segments: ProgressSegment[];
  /** The exercise on screen. */
  currentId: string | null;
}

/**
 * The workout as one segment per exercise (Dec 22): a segment fills by the share of its sets that are done (2 of 4 =
 * half) — done exercises are solid white, the rest white 30%. Decoration: "exercise N of M" under it says it in words.
 */
export function PlayerProgress({ segments, currentId }: PlayerProgressProps) {
  return (
    <div className="wp-progress" aria-hidden="true">
      {segments.map((segment) => {
        const fill = segment.total > 0 ? segment.done / segment.total : 0;
        return (
          <span
            key={segment.id}
            className={segment.id === currentId ? 'wp-progress-segment wp-progress-segment-current' : 'wp-progress-segment'}
            // The share lives in a CSS variable: the fill grows from the reading start (logical inline-size).
            style={{ '--wp-fill': fill } as CSSProperties}
          >
            <i className="wp-progress-fill" />
          </span>
        );
      })}
    </div>
  );
}
