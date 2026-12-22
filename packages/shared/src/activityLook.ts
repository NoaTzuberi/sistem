import type { ActivityTypeId } from '@sistem/types';

// THE look of her own workouts, one color + one line icon per type (docs/design/trainee-activities.html). Shared so
// her week (mobile), coach mode and the dashboard calendar all show a type the same way. Labels: activityDisplay.ts.
//
// Colors: the palette tokens `--activity-<color>` (packages/tokens/domains/workouts.css); the scopes that turn a color
// into `--act-fill / --act-tint / --act-ink / --act-chip-*` are packages/tokens/domains/activity-colors.css
// (`data-activity-color="<color>"` or class `.activity-color-<color>`).
//
// Icons: plain shapes on a 24×24 grid, drawn with a 2px round stroke by each app's icon component. TO SWAP an icon,
// replace its entry (the paths / circles / rects of a 24×24 line icon). "stand-in" entries have no exact icon yet.

/** The prototype's palette. */
export type ActivityColor = 'purple' | 'orchid' | 'blue' | 'pink' | 'orange' | 'cherry' | 'ink';

/** One color per type; the color follows the type from the picker to her week and the coach's views. */
export const ACTIVITY_COLORS: Record<ActivityTypeId, ActivityColor> = {
  // The prototype's choices.
  pilates: 'purple',
  yoga: 'orchid',
  swimming: 'blue',
  spinning: 'pink',
  functional_training: 'orange',
  dance: 'cherry',
  tennis_padel: 'blue',
  walking: 'purple',
  cycling: 'pink',
  studio: 'orchid',
  other: 'ink',
  // The rest of the questionnaire, spread over the same palette.
  gym_strength_training: 'cherry',
  calisthenics: 'purple',
  crossfit: 'orange',
  rowing: 'blue',
  hiking: 'orchid',
  jump_rope: 'pink',
  mobility: 'purple',
  boxing: 'cherry',
  martial_arts: 'orange',
  brazilian_jiu_jitsu: 'purple',
  muay_thai: 'pink',
  surfing: 'blue',
  skateboarding: 'orange',
  climbing: 'orchid',
  skiing: 'blue',
  snowboarding: 'purple',
  football_soccer: 'pink',
  basketball: 'orange',
  volleyball: 'orchid',
  table_tennis: 'cherry',
  badminton: 'purple',
  rugby: 'cherry',
  // Not offered any more; older activities keep a color.
  running: 'orange',
  tennis: 'blue',
};

export function activityColor(type: ActivityTypeId): ActivityColor {
  return ACTIVITY_COLORS[type] ?? 'ink';
}

/** One shape of a 24×24 line icon. */
export type ActivityIconShape =
  | readonly ['path', d: string]
  | readonly ['circle', cx: number, cy: number, r: number]
  | readonly ['rect', x: number, y: number, width: number, height: number, rx: number];

export const ACTIVITY_ICON_SHAPES: Record<ActivityTypeId, readonly ActivityIconShape[]> = {
  pilates: [['circle', 12, 5, 2], ['path', 'M5 20l4-6 3 2 3-5 4 1M9 14l-2-4h6']],
  yoga: [['circle', 12, 5, 2], ['path', 'M12 8v6M4 11l8 3 8-3M7 20h10M9 20l3-6 3 6']],
  swimming: [['path', 'M2 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M2 14c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0'], ['circle', 16, 6, 2], ['path', 'M6 11l4-4 4 2']],
  cycling: [['circle', 6, 16, 4], ['circle', 18, 16, 4], ['path', 'M6 16l4-8h5l3 8M10 8l2 8']],
  functional_training: [['path', 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12']],
  dance: [['path', 'M9 18V6l10-2v12'], ['circle', 6.5, 18, 2.5], ['circle', 16.5, 16, 2.5]],
  tennis_padel: [['circle', 12, 12, 9], ['path', 'M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8']],
  walking: [['circle', 13, 4, 2], ['path', 'M10 21l2-6 3 3v3M8 12l3-4 3 1 2 4M12 15l-1-5']],
  studio: [['path', 'M4 21V8l8-5 8 5v13M9 21v-6h6v6']],
  other: [['path', 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z']],
  running: [['circle', 15, 4, 2], ['path', 'M7 21l3-5 3 2 1 3M6 11l3-3 4 1 2 4 3 1M11 13l2-4']],
  spinning: [['circle', 17, 16, 3], ['path', 'M4 21h16M7 21l2-8h7M9 13L7.5 8H11M16 13l1-6h3']],
  gym_strength_training: [['path', 'M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8']],
  calisthenics: [['path', 'M3 3h18M8 3l2 5M16 3l-2 5'], ['circle', 12, 9, 2], ['path', 'M12 11v5M12 16l-2 5M12 16l2 5']],
  crossfit: [['path', 'M9 10V7a3 3 0 0 1 6 0v3'], ['circle', 12, 15, 6]],
  rowing: [['path', 'M2 19c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0'], ['path', 'M4 15L18 5M15.5 4l4 0-.5 3.5']],
  hiking: [['path', 'M2 20l7-12 4 6 3-4 6 10zM8 20l3-5']],
  jump_rope: [['path', 'M6 3v6M18 3v6'], ['path', 'M6 9c0 6.5 2.7 11 6 11s6-4.5 6-11']],
  // stand-in: arrows around a joint.
  mobility: [['path', 'M20 12a8 8 0 0 1-14.6 4.5M4 12a8 8 0 0 1 14.6-4.5'], ['path', 'M19 3.5V8h-4.5M5 20.5V16h4.5'], ['circle', 12, 12, 2]],
  boxing: [['path', 'M7 12V8a5 5 0 0 1 10 0v5a4 4 0 0 1-4 4H9a2 2 0 0 1-2-2z'], ['path', 'M7 12h4a1.5 1.5 0 0 1 0 3H7M8 17v4h8v-4']],
  // stand-in: a tied belt.
  martial_arts: [['path', 'M3 10h7M14 10h7M3 14h7M14 14h7'], ['rect', 10, 9, 4, 6, 1], ['path', 'M11 15l-2 6M13 15l2 6']],
  // stand-in: a gi (kimono).
  brazilian_jiu_jitsu: [['path', 'M8 3l4 6 4-6'], ['path', 'M8 3H5L3 9l3 1v11h12V10l3-1-2-6h-3'], ['path', 'M12 9v12']],
  // stand-in: a kick.
  muay_thai: [['circle', 8, 4, 2], ['path', 'M8 6v7l-2 8M8 13l12-3M8 9L4 11M8 9l4 1']],
  // stand-in: a wave.
  surfing: [['path', 'M2 16c4 0 4-9 10-9 3 0 5 2 5 4-2-1-5 0-5 3 0 2 1.5 2 3 2'], ['path', 'M2 20c2 1.2 4 1.2 6 0s4-1.2 6 0 4 1.2 6 0']],
  skateboarding: [['path', 'M3 11c0 1.5 1 2.5 2.5 2.5h13c1.5 0 2.5-1 2.5-2.5'], ['circle', 7, 17, 2], ['circle', 17, 17, 2]],
  climbing: [['rect', 4, 3, 16, 18, 2], ['circle', 9, 7, 1], ['circle', 15, 10, 1], ['circle', 9.5, 14, 1], ['circle', 14.5, 17.5, 1]],
  // stand-in: a skier.
  skiing: [['circle', 16, 4, 2], ['path', 'M3 16l17 5M8 9l4-2 3 3-3 4 2 4M5 14l3-5']],
  // stand-in: a snowflake.
  snowboarding: [['path', 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7'], ['path', 'M9 4l3 2 3-2M9 20l3-2 3 2']],
  football_soccer: [['circle', 12, 12, 9], ['path', 'M12 8l3.5 2.5-1.3 4h-4.4l-1.3-4z'], ['path', 'M12 3v5M15.5 10.5l5-1.5M14.2 14.5l2.8 4.5M9.8 14.5L7 19M8.5 10.5l-5-1.5']],
  basketball: [['circle', 12, 12, 9], ['path', 'M3 12h18M12 3v18M6 5a12 12 0 0 1 0 14M18 5a12 12 0 0 0 0 14']],
  volleyball: [['circle', 12, 12, 9], ['path', 'M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5M12 3c3 2 4.5 5 4.5 9M19.8 16.5c-3.3.6-6.8-.3-9.5-2.5M4.2 16.5c-.2-3.5 1.3-7 4.3-9']],
  table_tennis: [['circle', 10, 10, 6], ['path', 'M14.5 14.5L20 20'], ['circle', 19, 5, 1.5]],
  badminton: [['path', 'M7 3l2 11h6l2-11M12 3v11'], ['path', 'M9 14a3 3 0 0 0 6 0']],
  rugby: [['path', 'M5 19C2.5 16.5 3.5 9.5 6.5 6.5S16.5 2.5 19 5s1.5 9.5-1.5 12.5S7.5 21.5 5 19z'], ['path', 'M9.5 14.5l5-5M10 12l2 2M12 10l2 2']],
  tennis: [['circle', 12, 12, 9], ['path', 'M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8']],
};

/** The type's icon; unknown → "other". */
export function activityIconShapes(type: ActivityTypeId): readonly ActivityIconShape[] {
  return ACTIVITY_ICON_SHAPES[type] ?? ACTIVITY_ICON_SHAPES.other;
}
