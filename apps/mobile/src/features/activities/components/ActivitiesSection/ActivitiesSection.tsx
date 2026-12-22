import { useEffect, useState } from 'react';
import type { ActivityOccurrence } from '@sistem/types';
import { useCopy } from '@sistem/shared';
import { Eyebrow } from '../../../../components/common/Eyebrow/Eyebrow';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { activitiesCopy } from '../../copy';
import type { ActivitySheetMode } from '../../data/activityForm';
import type { useActivityWeek } from '../../hooks/useActivityWeek';
import { ActivityStrip } from '../ActivityStrip/ActivityStrip';
import { ActivitySheet } from '../ActivitySheet/ActivitySheet';
import { ActivityDetailSheet } from '../ActivityDetailSheet/ActivityDetailSheet';
import './ActivitiesSection.css';

interface ActivitiesSectionProps {
  activities: ReturnType<typeof useActivityWeek>;
  /** Bumped by the screen ("אימון קבוע / חד-פעמי" in the free-workout sheet): opens the add sheet. */
  addRequest: number;
}

/**
 * Her own workouts on her week (Dec 22): this week's as tiles in their colors, "+ workout", the two-step add / edit sheet
 * and the details sheet. Shown with or without a coach plan.
 */
export function ActivitiesSection({ activities, addRequest }: ActivitiesSectionProps) {
  const copy = useCopy(activitiesCopy);
  const { week, error, reload, setDone, actionError } = activities;
  const [sheet, setSheet] = useState<ActivitySheetMode | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    if (addRequest > 0) setSheet({ kind: 'create' });
  }, [addRequest]);

  const keyOf = (occurrence: ActivityOccurrence) => `${occurrence.activityId}:${occurrence.date}`;
  // The open tile follows the week (a done mark updates it in place).
  const open = week?.occurrences.find((occurrence) => keyOf(occurrence) === openKey) ?? null;
  const today = week?.today ?? new Date().toISOString().slice(0, 10);

  return (
    <section className="activities-section" aria-labelledby="activities-section-title">
      <div className="activities-section-head">
        <h2 className="activities-section-title" id="activities-section-title">
          <Eyebrow>{copy.sectionEyebrow}</Eyebrow>
          {copy.sectionTitle}
        </h2>
        <button type="button" className="activities-section-add" onClick={() => setSheet({ kind: 'create' })}>
          {copy.addButton}
        </button>
      </div>

      {error && !week && <StateMessage onRetry={reload}>{error}</StateMessage>}
      {week && week.occurrences.length === 0 && <p className="activities-section-empty">{copy.sectionEmpty}</p>}
      {week && (
        <ActivityStrip
          occurrences={week.occurrences}
          label={copy.sectionTitle}
          onOpen={(occurrence) => setOpenKey(keyOf(occurrence))}
          onAdd={() => setSheet({ kind: 'create' })}
        />
      )}
      {actionError && (
        <p className="activities-section-error" role="alert">
          {actionError}
        </p>
      )}

      <ActivityDetailSheet
        occurrence={sheet ? null : open}
        today={today}
        onClose={() => setOpenKey(null)}
        onToggleDone={(occurrence) => void setDone(occurrence, !occurrence.done)}
        onEdit={(occurrence) => setSheet({ kind: 'occurrence', occurrence })}
        onChanged={reload}
      />
      <ActivitySheet
        mode={sheet}
        today={today}
        fromQuestionnaire={week?.questionnaireTypes ?? []}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          setOpenKey(null);
          reload();
        }}
      />
    </section>
  );
}
