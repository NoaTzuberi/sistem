import type { ReactNode } from 'react';
import type { ActivityTypeId } from '@sistem/types';

// THE icon map for her own workouts and the free-workout sheet (docs/design/trainee-activities.html style: 24px grid,
// 2px stroke, round caps and joins — the <svg> wrapper is in components/ActivityIcon). Each entry is the inside of
// one <svg viewBox="0 0 24 24">.
//
// TO SWAP an icon: replace its entry here (paste the paths of a 24×24 line icon). Entries marked "stand-in" have no
// exact icon yet (listed in docs/phase-reports/activities-redesign.md) — the owner can bring custom ones.

export const ACTIVITY_ICONS: Record<ActivityTypeId, ReactNode> = {
  // From the prototype.
  pilates: (
    <>
      <circle cx="12" cy="5" r="2" />
      <path d="M5 20l4-6 3 2 3-5 4 1M9 14l-2-4h6" />
    </>
  ),
  yoga: (
    <>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 8v6M4 11l8 3 8-3M7 20h10M9 20l3-6 3 6" />
    </>
  ),
  swimming: (
    <>
      <path d="M2 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M2 14c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0" />
      <circle cx="16" cy="6" r="2" />
      <path d="M6 11l4-4 4 2" />
    </>
  ),
  cycling: (
    <>
      <circle cx="6" cy="16" r="4" />
      <circle cx="18" cy="16" r="4" />
      <path d="M6 16l4-8h5l3 8M10 8l2 8" />
    </>
  ),
  functional_training: <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />,
  dance: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  tennis_padel: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" />
    </>
  ),
  walking: (
    <>
      <circle cx="13" cy="4" r="2" />
      <path d="M10 21l2-6 3 3v3M8 12l3-4 3 1 2 4M12 15l-1-5" />
    </>
  ),
  studio: <path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6" />,
  other: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
  running: (
    <>
      <circle cx="15" cy="4" r="2" />
      <path d="M7 21l3-5 3 2 1 3M6 11l3-3 4 1 2 4 3 1M11 13l2-4" />
    </>
  ),

  // Drawn for this list in the same style.
  spinning: (
    <>
      {/* A stationary bike: flywheel, frame, seat and bars. */}
      <circle cx="17" cy="16" r="3" />
      <path d="M4 21h16M7 21l2-8h7M9 13L7.5 8H11M16 13l1-6h3" />
    </>
  ),
  gym_strength_training: <path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8" />,
  calisthenics: (
    <>
      {/* Hanging from a bar. */}
      <path d="M3 3h18M8 3l2 5M16 3l-2 5" />
      <circle cx="12" cy="9" r="2" />
      <path d="M12 11v5M12 16l-2 5M12 16l2 5" />
    </>
  ),
  crossfit: (
    <>
      {/* A kettlebell. */}
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
      <circle cx="12" cy="15" r="6" />
    </>
  ),
  rowing: (
    <>
      <path d="M2 19c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0" />
      <path d="M4 15L18 5M15.5 4l4 0-.5 3.5" />
    </>
  ),
  hiking: <path d="M2 20l7-12 4 6 3-4 6 10zM8 20l3-5" />,
  jump_rope: (
    <>
      <path d="M6 3v6M18 3v6" />
      <path d="M6 9c0 6.5 2.7 11 6 11s6-4.5 6-11" />
    </>
  ),
  mobility: (
    // stand-in: arrows around a joint.
    <>
      <path d="M20 12a8 8 0 0 1-14.6 4.5M4 12a8 8 0 0 1 14.6-4.5" />
      <path d="M19 3.5V8h-4.5M5 20.5V16h4.5" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  boxing: (
    <>
      {/* A boxing glove. */}
      <path d="M7 12V8a5 5 0 0 1 10 0v5a4 4 0 0 1-4 4H9a2 2 0 0 1-2-2z" />
      <path d="M7 12h4a1.5 1.5 0 0 1 0 3H7M8 17v4h8v-4" />
    </>
  ),
  martial_arts: (
    // stand-in: a tied belt.
    <>
      <path d="M3 10h7M14 10h7M3 14h7M14 14h7" />
      <rect x="10" y="9" width="4" height="6" rx="1" />
      <path d="M11 15l-2 6M13 15l2 6" />
    </>
  ),
  brazilian_jiu_jitsu: (
    // stand-in: a gi (kimono).
    <>
      <path d="M8 3l4 6 4-6" />
      <path d="M8 3H5L3 9l3 1v11h12V10l3-1-2-6h-3" />
      <path d="M12 9v12" />
    </>
  ),
  muay_thai: (
    // stand-in: a kick.
    <>
      <circle cx="8" cy="4" r="2" />
      <path d="M8 6v7l-2 8M8 13l12-3M8 9L4 11M8 9l4 1" />
    </>
  ),
  surfing: (
    // stand-in: a wave.
    <>
      <path d="M2 16c4 0 4-9 10-9 3 0 5 2 5 4-2-1-5 0-5 3 0 2 1.5 2 3 2" />
      <path d="M2 20c2 1.2 4 1.2 6 0s4-1.2 6 0 4 1.2 6 0" />
    </>
  ),
  skateboarding: (
    <>
      <path d="M3 11c0 1.5 1 2.5 2.5 2.5h13c1.5 0 2.5-1 2.5-2.5" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  climbing: (
    <>
      {/* A climbing wall with holds. */}
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="9" cy="7" r="1" />
      <circle cx="15" cy="10" r="1" />
      <circle cx="9.5" cy="14" r="1" />
      <circle cx="14.5" cy="17.5" r="1" />
    </>
  ),
  skiing: (
    // stand-in: a skier.
    <>
      <circle cx="16" cy="4" r="2" />
      <path d="M3 16l17 5M8 9l4-2 3 3-3 4 2 4M5 14l3-5" />
    </>
  ),
  snowboarding: (
    // stand-in: a snowflake.
    <>
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
      <path d="M9 4l3 2 3-2M9 20l3-2 3 2" />
    </>
  ),
  football_soccer: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8l3.5 2.5-1.3 4h-4.4l-1.3-4z" />
      <path d="M12 3v5M15.5 10.5l5-1.5M14.2 14.5l2.8 4.5M9.8 14.5L7 19M8.5 10.5l-5-1.5" />
    </>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M6 5a12 12 0 0 1 0 14M18 5a12 12 0 0 0 0 14" />
    </>
  ),
  volleyball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5M12 3c3 2 4.5 5 4.5 9M19.8 16.5c-3.3.6-6.8-.3-9.5-2.5M4.2 16.5c-.2-3.5 1.3-7 4.3-9" />
    </>
  ),
  table_tennis: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M14.5 14.5L20 20" />
      <circle cx="19" cy="5" r="1.5" />
    </>
  ),
  badminton: (
    <>
      {/* A shuttlecock. */}
      <path d="M7 3l2 11h6l2-11M12 3v11" />
      <path d="M9 14a3 3 0 0 0 6 0" />
    </>
  ),
  rugby: (
    <>
      <path d="M5 19C2.5 16.5 3.5 9.5 6.5 6.5S16.5 2.5 19 5s1.5 9.5-1.5 12.5S7.5 21.5 5 19z" />
      <path d="M9.5 14.5l5-5M10 12l2 2M12 10l2 2" />
    </>
  ),
  tennis: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" />
    </>
  ),
};

/** The free-workout sheet's four cards (the prototype's icons). */
export const FREE_MENU_ICONS = {
  strength: ACTIVITY_ICONS.functional_training,
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9 2h6" />
    </>
  ),
  run: ACTIVITY_ICONS.running,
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
  plus: <path d="M12 5v14M5 12h14" />,
  pause: <path d="M9 5v14M15 5v14" />,
  play: <path d="M8 5l11 7-11 7z" />,
} satisfies Record<string, ReactNode>;
