import type { ActivityTypeId } from '@sistem/types';
import { activityIconShapes } from '@sistem/shared';
import './ActivityTypeIcon.css';

/**
 * Her workout type's line icon (the shared map, @sistem/shared activityLook.ts — the same icon as in her app): 24px
 * grid, 2px round stroke. Decorative; the name is beside it.
 */
export function ActivityTypeIcon({ type, size = 16 }: { type: ActivityTypeId; size?: number }) {
  return (
    <svg
      className="activity-type-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {activityIconShapes(type).map((shape, index) => {
        if (shape[0] === 'path') return <path key={index} d={shape[1]} />;
        if (shape[0] === 'circle') return <circle key={index} cx={shape[1]} cy={shape[2]} r={shape[3]} />;
        return <rect key={index} x={shape[1]} y={shape[2]} width={shape[3]} height={shape[4]} rx={shape[5]} />;
      })}
    </svg>
  );
}
