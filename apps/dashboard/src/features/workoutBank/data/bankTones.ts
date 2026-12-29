import type { BankEquipment, BankLocation, BankSubcategory } from '@sistem/types';
import type { IconName } from '../../../components/common/Icon/iconPaths';

// One tone + icon per workout type (the prototype's colors; tokens in domains/workoutBank.css).
export type BankTone = 'lower' | 'upper' | 'full' | 'glutes' | 'core' | 'aerobic' | 'gym' | 'home' | 'all';

export const TYPE_FILTERS: { id: BankSubcategory | 'all'; tone: BankTone; icon: IconName }[] = [
  { id: 'all', tone: 'all', icon: 'grid' },
  { id: 'lower', tone: 'lower', icon: 'leg' },
  { id: 'upper', tone: 'upper', icon: 'arm' },
  { id: 'full_body', tone: 'full', icon: 'bodyweight' },
  { id: 'glutes', tone: 'glutes', icon: 'glute' },
  { id: 'legs', tone: 'lower', icon: 'leg' },
  { id: 'core', tone: 'core', icon: 'core' },
  { id: 'back', tone: 'upper', icon: 'arm' },
  { id: 'aerobic', tone: 'aerobic', icon: 'bolt' },
];

const TYPE_BY_ID = new Map(TYPE_FILTERS.map((type) => [type.id, type]));

export function typeTone(subcategory: BankSubcategory): BankTone {
  return subcategory === 'warmup' ? 'core' : (TYPE_BY_ID.get(subcategory)?.tone ?? 'full');
}

export function typeIcon(subcategory: BankSubcategory): IconName {
  return subcategory === 'warmup' ? 'flame' : (TYPE_BY_ID.get(subcategory)?.icon ?? 'dumbbell');
}

export const LOCATION_FILTERS: { id: BankLocation | 'all'; tone: BankTone; icon: IconName }[] = [
  { id: 'all', tone: 'all', icon: 'grid' },
  { id: 'gym', tone: 'gym', icon: 'gym' },
  { id: 'home', tone: 'home', icon: 'home' },
];

export const EQUIPMENT_ICONS: Record<BankEquipment, IconName> = {
  barbell: 'eqBarbell',
  smith: 'eqSmith',
  machines: 'eqMachine',
  cables: 'eqCable',
  dumbbells: 'dumbbell',
  bands: 'eqBand',
  loop_band: 'eqLoop',
  trx: 'eqTrx',
  bottles: 'eqBottle',
  bench: 'eqBench',
  none: 'bodyweight',
};
