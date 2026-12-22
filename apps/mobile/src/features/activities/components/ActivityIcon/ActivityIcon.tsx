import type { ReactNode } from 'react';
import type { ActivityTypeId } from '@sistem/types';
import { activityIconShapes } from '@sistem/shared';
import { renderIconShapes } from '../../data/activityIcons';
import './ActivityIcon.css';

interface LineIconProps {
  children: ReactNode;
  size?: number;
  className?: string;
}

/** A line icon in the prototype's style (24px grid, 2px stroke, round caps). Decorative. */
export function LineIcon({ children, size = 20, className }: LineIconProps) {
  return (
    <svg
      className={['line-icon', className].filter(Boolean).join(' ')}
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
      {children}
    </svg>
  );
}

/** The workout type's icon (@sistem/shared activityLook.ts); unknown → "other". */
export function ActivityIcon({ type, size = 20, className }: { type: ActivityTypeId; size?: number; className?: string }) {
  return (
    <LineIcon size={size} className={className}>
      {renderIconShapes(activityIconShapes(type))}
    </LineIcon>
  );
}
