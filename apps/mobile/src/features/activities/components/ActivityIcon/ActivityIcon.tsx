import type { ComponentType } from 'react';
import type { ActivityTypeId } from '@sistem/types';
import {
  IconBallBasketball,
  IconBallFootball,
  IconBallTennis,
  IconBallVolleyball,
  IconBarbell,
  IconBike,
  IconBuildingCommunity,
  IconHeartbeat,
  IconKarate,
  IconMountain,
  IconMusic,
  IconPingPong,
  IconRipple,
  IconRun,
  IconSkateboard,
  IconSkiJumping,
  IconSnowflake,
  IconSparkles,
  IconStretching,
  IconSwimming,
  IconTrekking,
  IconWalk,
  IconYoga,
} from '@tabler/icons-react';
import './ActivityIcon.css';

// One icon per activity type (Dec 22); unknown → sparkles.

type TablerIcon = ComponentType<{ size?: number; stroke?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;

const ICONS: Partial<Record<ActivityTypeId, TablerIcon>> = {
  gym_strength_training: IconBarbell,
  calisthenics: IconStretching,
  functional_training: IconBarbell,
  crossfit: IconBarbell,
  running: IconRun,
  cycling: IconBike,
  spinning: IconBike,
  swimming: IconSwimming,
  rowing: IconRipple,
  hiking: IconTrekking,
  walking: IconWalk,
  jump_rope: IconHeartbeat,
  yoga: IconYoga,
  pilates: IconStretching,
  mobility: IconStretching,
  dance: IconMusic,
  boxing: IconKarate,
  martial_arts: IconKarate,
  brazilian_jiu_jitsu: IconKarate,
  muay_thai: IconKarate,
  surfing: IconRipple,
  skateboarding: IconSkateboard,
  climbing: IconMountain,
  skiing: IconSkiJumping,
  snowboarding: IconSnowflake,
  football_soccer: IconBallFootball,
  basketball: IconBallBasketball,
  tennis: IconBallTennis,
  tennis_padel: IconBallTennis,
  volleyball: IconBallVolleyball,
  table_tennis: IconPingPong,
  badminton: IconBallTennis,
  rugby: IconBallFootball,
  studio: IconBuildingCommunity,
  other: IconSparkles,
};

/** The activity's icon (decorative). */
export function ActivityIcon({ type, size = 20, className }: { type: ActivityTypeId; size?: number; className?: string }) {
  const Icon = ICONS[type] ?? IconSparkles;
  return <Icon size={size} stroke={2} className={['activity-icon', className].filter(Boolean).join(' ')} aria-hidden="true" />;
}
