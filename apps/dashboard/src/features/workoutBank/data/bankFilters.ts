import { searchByText } from '@sistem/shared';
import type { BankHomeEquipment, BankLevel, BankLocation, BankSubcategory, BankTemplateSummary } from '@sistem/types';

// Pure: the bank page's filters. Location + home equipment, type, level, length and the search.

export type DurationFilter = 'all' | 'short' | 'medium' | 'long';

export interface BankFilters {
  location: BankLocation | 'all';
  /** Only with location "home"; null = both. */
  homeEquipment: BankHomeEquipment | null;
  type: BankSubcategory | 'all';
  level: BankLevel | 'all';
  duration: DurationFilter;
  query: string;
}

export const DEFAULT_FILTERS: BankFilters = { location: 'all', homeEquipment: null, type: 'all', level: 'all', duration: 'all', query: '' };

export function matchesDuration(minutes: number | undefined, duration: DurationFilter): boolean {
  if (duration === 'all' || minutes === undefined) return duration === 'all';
  if (duration === 'short') return minutes <= 25;
  if (duration === 'medium') return minutes > 25 && minutes <= 40;
  return minutes > 40;
}

/** A level "any" workout fits every level. */
function matchesLevel(level: BankLevel, wanted: BankFilters['level']): boolean {
  return wanted === 'all' || level === wanted || level === 'any';
}

function matchesPlace(item: BankTemplateSummary, filters: Pick<BankFilters, 'location' | 'homeEquipment'>): boolean {
  if (filters.location === 'all') return true;
  if (item.location !== filters.location) return false;
  return filters.location !== 'home' || filters.homeEquipment === null || item.homeEquipment === filters.homeEquipment;
}

export function filterBank(items: BankTemplateSummary[], filters: BankFilters): BankTemplateSummary[] {
  const narrowed = items.filter(
    (item) =>
      matchesPlace(item, filters) &&
      (filters.type === 'all' || item.subcategory === filters.type) &&
      matchesLevel(item.level, filters.level) &&
      matchesDuration(item.durationMin, filters.duration),
  );
  return filters.query.trim() ? searchByText(narrowed, filters.query, (item) => `${item.title} ${item.kicker ?? ''} ${item.description ?? ''}`) : narrowed;
}

/** The location tiles' counts (all the other filters ignored, like the prototype). */
export function locationCounts(items: BankTemplateSummary[]): Record<BankLocation | 'all', number> {
  return {
    all: items.length,
    gym: items.filter((item) => item.location === 'gym').length,
    home: items.filter((item) => item.location === 'home').length,
  };
}

/** Types offered: only the ones with a workout in the chosen place ("הכול" always). */
export function typesIn(items: BankTemplateSummary[], filters: Pick<BankFilters, 'location' | 'homeEquipment'>): Set<BankSubcategory> {
  return new Set(items.filter((item) => matchesPlace(item, filters)).map((item) => item.subcategory));
}

/** How many of the sheet's filters (level, length) are on — the button's badge. */
export function sheetFilterCount(filters: BankFilters): number {
  return (filters.level !== 'all' ? 1 : 0) + (filters.duration !== 'all' ? 1 : 0);
}
