import { useState } from 'react';
import type { TraineeActivity, Weekday } from '@sistem/types';
import { activityName, fill, formatDateOnly, useCopy, useI18n, weekdayName } from '@sistem/shared';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { ROUTES } from '../../../../app/config/routes';
import { SubScreenHeader } from '../../../profile/components/SubScreenHeader/SubScreenHeader';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import type { ActivitySheetMode } from '../../data/activityForm';
import { LINE_ICONS } from '../../data/activityIcons';
import { activityColor } from '../../data/activityTypes';
import { useActivityWeek } from '../../hooks/useActivityWeek';
import { useMySeries } from '../../hooks/useMySeries';
import { ActivityBadge } from '../../components/ActivityBadge/ActivityBadge';
import { LineIcon } from '../../components/ActivityIcon/ActivityIcon';
import { ActivitySheet } from '../../components/ActivitySheet/ActivitySheet';
import './MyActivitiesPage.css';

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const CREATE: ActivitySheetMode = { kind: 'create' };

/**
 * "האימונים הקבועים שלי" (Settings; docs/design/trainee-activities.html, screen 5): every weekly series of hers as a
 * card in its color — its days, time, length, place, status — with edit, pause / resume and stop, and "+ new".
 * Stopping keeps the past.
 */
export function MyActivitiesPage() {
  const copy = useCopy(activitiesCopy);
  const { language, plural } = useI18n();
  const mine = useMySeries();
  // Her questionnaire's types for the picker's first group.
  const { week } = useActivityWeek();
  const [sheet, setSheet] = useState<ActivitySheetMode | null>(null);
  const [stopping, setStopping] = useState<TraineeActivity | null>(null);
  const today = week?.today ?? new Date().toISOString().slice(0, 10);
  const statusLabel = { active: copy.statusActive, paused: copy.statusPaused, ended: copy.statusEnded };

  return (
    <AppShell bleed surface="soft">
      <div className="ma-screen">
        <SubScreenHeader title={copy.myListTitle} fallbackPath={ROUTES.SETTINGS} subtitle={copy.myListIntro} />
        <div className="ma-content">
          {mine.isLoading && <StateMessage>{copy.loading}</StateMessage>}
          {mine.error && !mine.isLoading && <StateMessage onRetry={mine.reload}>{mine.error}</StateMessage>}
          {!mine.isLoading && !mine.error && mine.series.length === 0 && <p className="ma-empty">{copy.myListEmpty}</p>}
          {mine.actionError && (
            <p className="ma-error" role="alert">
              {mine.actionError}
            </p>
          )}
          <ul className="ma-list">
            {mine.series.map((activity) => {
              const name = activityName(activity, language);
              const busy = mine.busyId === activity.id;
              const schedule = activity.schedule;
              const days = schedule.kind === 'weekly' ? schedule.weekdays : [];
              const endDate = schedule.kind === 'weekly' ? schedule.endDate : null;
              const chips = [
                activity.time && { key: 'time', text: activity.time, numeric: true },
                activity.durationMin && { key: 'duration', text: fill(copy.durationChip, { count: activity.durationMin }), numeric: true },
                activity.place && { key: 'place', text: activity.place, numeric: false },
                endDate && { key: 'end', text: fill(copy.untilDate, { date: formatDateOnly(endDate, language) }), numeric: false },
              ].filter((chip): chip is { key: string; text: string; numeric: boolean } => Boolean(chip));
              return (
                <li key={activity.id} className="ma-card" data-status={activity.status} data-activity-color={activityColor(activity.type)}>
                  <div className="ma-band">
                    <ActivityBadge type={activity.type} />
                    <div className="ma-band-text">
                      <bdi className="ma-name display-name" {...nameScript(name)}>
                        {name}
                      </bdi>
                      <span className="ma-times">{plural(copy.timesPerWeek, days.length)}</span>
                    </div>
                    <span className="ma-status">{statusLabel[activity.status]}</span>
                  </div>
                  <div className="ma-body">
                    <p className="ma-days" role="img" aria-label={days.map((day) => weekdayName(day, language, 'long')).join(', ')}>
                      {WEEKDAYS.map((day) => (
                        <span key={day} className="ma-day" data-on={days.includes(day) || undefined}>
                          {weekdayName(day, language, 'narrow')}
                        </span>
                      ))}
                    </p>
                    {chips.length > 0 && (
                      <div className="ma-chips">
                        {chips.map((chip) => (
                          <bdi key={chip.key} className={'ma-chip' + (chip.numeric ? ' ma-chip-num' : '')} dir={chip.numeric ? 'ltr' : 'auto'}>
                            {chip.text}
                          </bdi>
                        ))}
                      </div>
                    )}
                    {activity.status !== 'ended' && (
                      <div className="ma-actions">
                        <button type="button" className="ma-action" onClick={() => setSheet({ kind: 'series', activity })} disabled={busy}>
                          <LineIcon size={15}>{LINE_ICONS.pencil}</LineIcon>
                          {copy.edit}
                        </button>
                        <button
                          type="button"
                          className="ma-action"
                          disabled={busy}
                          onClick={() => void (activity.status === 'paused' ? mine.resume(activity.id) : mine.pause(activity.id))}
                        >
                          <LineIcon size={15}>{activity.status === 'paused' ? LINE_ICONS.play : LINE_ICONS.pause}</LineIcon>
                          {activity.status === 'paused' ? copy.resume : copy.pause}
                        </button>
                        <button type="button" className="ma-stop" disabled={busy} onClick={() => setStopping(activity)}>
                          {copy.stopSeries}
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {!mine.isLoading && !mine.error && (
            <button type="button" className="ma-add" onClick={() => setSheet(CREATE)}>
              <span className="ma-add-plus">
                <LineIcon size={20}>{LINE_ICONS.plus}</LineIcon>
              </span>
              {copy.newRecurring}
            </button>
          )}
        </div>
      </div>

      <ActivitySheet
        mode={sheet}
        today={today}
        fromQuestionnaire={week?.questionnaireTypes ?? []}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          mine.reload();
        }}
      />
      <ConfirmSheet
        isOpen={stopping !== null}
        icon={<LineIcon size={22}>{LINE_ICONS.stop}</LineIcon>}
        title={copy.stopTitle}
        message={copy.stopText}
        confirmLabel={copy.stopConfirm}
        cancelLabel={copy.cancel}
        isWorking={stopping !== null && mine.busyId === stopping.id}
        onConfirm={() => {
          if (stopping) void mine.stop(stopping.id).then(() => setStopping(null));
        }}
        onCancel={() => setStopping(null)}
      />
    </AppShell>
  );
}
