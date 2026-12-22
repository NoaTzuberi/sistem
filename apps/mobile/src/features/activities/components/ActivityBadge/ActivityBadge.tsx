import type { ReactNode } from 'react';
import type { ActivityTypeId } from '@sistem/types';
import { ActivityIcon, LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityBadge.css';

interface ActivityBadgeProps {
  /** The type's icon, or `icon` for anything else (the free-workout cards). */
  type?: ActivityTypeId;
  icon?: ReactNode;
  className?: string;
}

/**
 * The colored square with a white line icon (docs/design/trainee-activities.html). Its color comes from the nearest
 * `data-activity-color` around it; its size from `--activity-badge-size` (the parent sets it).
 */
export function ActivityBadge({ type, icon, className }: ActivityBadgeProps) {
  return (
    <span className={['activity-badge', className].filter(Boolean).join(' ')} aria-hidden="true">
      {type ? <ActivityIcon type={type} className="activity-badge-icon" /> : <LineIcon className="activity-badge-icon">{icon}</LineIcon>}
    </span>
  );
}
