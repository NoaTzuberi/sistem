import type { useActivitySheets } from '../../hooks/useActivitySheets';
import { ActivityDetailSheet } from '../ActivityDetailSheet/ActivityDetailSheet';
import { ActivitySheet } from '../ActivitySheet/ActivitySheet';

/** Her workout sheets on Workouts: a tile's details, and the two-step add / edit sheet (state: useActivitySheets). */
export function ActivitySheets({ sheets }: { sheets: ReturnType<typeof useActivitySheets> }) {
  const { activities, sheet, open, today } = sheets;
  return (
    <>
      <ActivityDetailSheet
        occurrence={sheet ? null : open}
        today={today}
        onClose={sheets.closeDetails}
        onToggleDone={(occurrence) => void activities.setDone(occurrence, !occurrence.done)}
        onEdit={sheets.edit}
        onChanged={activities.reload}
      />
      <ActivitySheet
        mode={sheet}
        today={today}
        fromQuestionnaire={activities.week?.questionnaireTypes ?? []}
        onClose={sheets.closeSheet}
        onSaved={sheets.saved}
      />
    </>
  );
}
