import type { ReactNode } from 'react';
import type { ActivityIconShape } from '@sistem/shared';
import { activityIconShapes } from '@sistem/shared';

// The free-workout sheet's and the sheets' small line icons (docs/design/trainee-activities.html style: 24px grid,
// 2px stroke, round caps and joins — the <svg> wrapper is in components/ActivityIcon). Each entry is the inside of
// one <svg viewBox="0 0 24 24">. The per-TYPE icons live in @sistem/shared activityLook.ts (shared with the coach's
// views); swap a type's icon there.

/** A shared type icon's shapes as SVG children. */
export function renderIconShapes(shapes: readonly ActivityIconShape[]): ReactNode {
  return shapes.map((shape, index) => {
    if (shape[0] === 'path') return <path key={index} d={shape[1]} />;
    if (shape[0] === 'circle') return <circle key={index} cx={shape[1]} cy={shape[2]} r={shape[3]} />;
    return <rect key={index} x={shape[1]} y={shape[2]} width={shape[3]} height={shape[4]} rx={shape[5]} />;
  });
}

/** The free-workout sheet's four cards (the prototype's icons). */
export const FREE_MENU_ICONS = {
  strength: renderIconShapes(activityIconShapes('functional_training')),
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9 2h6" />
    </>
  ),
  run: renderIconShapes(activityIconShapes('running')),
  activity: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4M8 15h3" />
    </>
  ),
} satisfies Record<string, ReactNode>;

/** Small line icons of the add / details sheets (same style). */
export const LINE_ICONS = {
  pencil: <path d="M4 20h4L19 9l-4-4L4 16v4z" />,
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  note: <path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />,
  stop: <rect x="5" y="5" width="14" height="14" rx="3" />,
  repeat: <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />,
  check: <path d="m5 12 5 5 9-10" />,
  // A calendar with a sparkle (the empty week's hero).
  calendarSparkle: (
    <>
      <path d="M21 11V8a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5M3 10h18M8 3v4M16 3v4" />
      <path d="M17.5 14l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  pause: <path d="M9 5v14M15 5v14" />,
  play: <path d="M8 5l11 7-11 7z" />,
} satisfies Record<string, ReactNode>;
