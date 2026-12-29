import { useCallback, useMemo, useState } from 'react';
import { useCopy, useLoad } from '@sistem/shared';
import type { BankSubcategory } from '@sistem/types';
import { listBank } from '../../../services/workoutBank/workoutBankService';
import { DEFAULT_FILTERS, filterBank, locationCounts, sheetFilterCount, typesIn, type BankFilters } from '../data/bankFilters';
import { workoutBankCopy } from '../copy';

export type BankScope = 'system' | 'mine';

/** The bank list of one section (Sistem / mine) and its filters. Filters are kept when the section changes. */
export function useWorkoutBank(initialScope: BankScope = 'system') {
  const copy = useCopy(workoutBankCopy);
  const [scope, setScope] = useState<BankScope>(initialScope);
  const [filters, setFilters] = useState<BankFilters>(DEFAULT_FILTERS);
  const load = useCallback(() => listBank(scope), [scope]);
  const { data, error, isLoading, reload } = useLoad(load, copy.loadError);

  const items = useMemo(() => data?.items ?? [], [data]);
  const visible = useMemo(() => filterBank(items, filters), [items, filters]);
  const counts = useMemo(() => locationCounts(items), [items]);
  const availableTypes = useMemo(() => typesIn(items, filters), [items, filters]);

  function update(patch: Partial<BankFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return {
    scope,
    setScope,
    sectionCounts: data?.counts,
    items,
    visible,
    counts,
    availableTypes,
    filters,
    sheetFilters: sheetFilterCount(filters),
    /** Choosing a location clears the home row and a type that place has no workout of. */
    setLocation: (location: BankFilters['location']) => update({ location, homeEquipment: null, type: 'all' }),
    setHomeEquipment: (homeEquipment: BankFilters['homeEquipment']) =>
      update({ homeEquipment: filters.homeEquipment === homeEquipment ? null : homeEquipment }),
    setType: (type: BankSubcategory | 'all') => update({ type }),
    setLevelAndDuration: (patch: Pick<BankFilters, 'level' | 'duration'>) => update(patch),
    setQuery: (query: string) => update({ query }),
    countFor: (patch: Partial<BankFilters>) => filterBank(items, { ...filters, ...patch }).length,
    error,
    isLoading: isLoading && !data,
    reload,
  };
}

export type WorkoutBankState = ReturnType<typeof useWorkoutBank>;
