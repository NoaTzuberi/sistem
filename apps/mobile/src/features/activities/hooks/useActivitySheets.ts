import { useEffect, useState } from 'react';
import type { ActivityOccurrence } from '@sistem/types';
import type { ActivitySheetMode } from '../data/activityForm';
import type { useActivityWeek } from './useActivityWeek';

const keyOf = (occurrence: ActivityOccurrence) => `${occurrence.activityId}:${occurrence.date}`;

/**
 * Which of her workout sheets is open on Workouts: the details of a tile, or the add / edit sheet. `addRequest` is
 * bumped by the free-workout sheet ("אימון קבוע / חד-פעמי") to open the add sheet.
 */
export function useActivitySheets(activities: ReturnType<typeof useActivityWeek>, addRequest: number) {
  const [sheet, setSheet] = useState<ActivitySheetMode | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    if (addRequest > 0) setSheet({ kind: 'create' });
  }, [addRequest]);

  const week = activities.week;
  // The open tile follows the week (a done mark updates it in place).
  const open = week?.occurrences.find((occurrence) => keyOf(occurrence) === openKey) ?? null;

  return {
    activities,
    sheet,
    open,
    today: week?.today ?? new Date().toISOString().slice(0, 10),
    openDetails: (occurrence: ActivityOccurrence) => setOpenKey(keyOf(occurrence)),
    closeDetails: () => setOpenKey(null),
    create: () => setSheet({ kind: 'create' }),
    edit: (occurrence: ActivityOccurrence) => setSheet({ kind: 'occurrence', occurrence }),
    closeSheet: () => setSheet(null),
    saved: () => {
      setSheet(null);
      setOpenKey(null);
      activities.reload();
    },
  };
}
