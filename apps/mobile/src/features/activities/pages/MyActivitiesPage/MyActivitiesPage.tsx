import { useState } from 'react';
import type { ActivitySchedule, TraineeActivity } from '@sistem/types';
import { activityName, activityTimeLine, fill, formatDateOnly, useCopy, useLanguage, weekdayName } from '@sistem/shared';
import type { Language } from '@sistem/types';
import { IconPlayerStop } from '@tabler/icons-react';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { ROUTES } from '../../../../app/config/routes';
import { SubScreenHeader } from '../../../profile/components/SubScreenHeader/SubScreenHeader';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import type { ActivitySheetMode } from '../../data/activityForm';
import { useMySeries } from '../../hooks/useMySeries';
import { ActivityIcon } from '../../components/ActivityIcon/ActivityIcon';
import { ActivitySheet } from '../../components/ActivitySheet/ActivitySheet';
import './MyActivitiesPage.css';

function describeSchedule(schedule: ActivitySchedule, language: Language, copy: (typeof activitiesCopy)['he']): string {
  if (schedule.kind === 'once') return formatDateOnly(schedule.date, language);
  const days = schedule.weekdays.map((day) => weekdayName(day, language, 'short')).join(', ');
  const every = fill(copy.everyDays, { days });
  return schedule.endDate ? `${every} · ${fill(copy.untilDate, { date: formatDateOnly(schedule.endDate, language) })}` : every;
}

/**
 * "My regular activities" (Settings, Dec 22): every weekly series of hers — see, edit, pause / resume or stop each in
 * one place. Stopping keeps the past.
 */
export function MyActivitiesPage() {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const mine = useMySeries();
  const [sheet, setSheet] = useState<ActivitySheetMode | null>(null);
  const [stopping, setStopping] = useState<TraineeActivity | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const statusLabel = { active: copy.statusActive, paused: copy.statusPaused, ended: copy.statusEnded };

  return (
    <AppShell bleed surface="soft">
      <div className="ma-screen">
        <SubScreenHeader title={copy.myListTitle} fallbackPath={ROUTES.SETTINGS} />
        <div className="ma-content">
          {mine.isLoading && <StateMessage>{copy.loading}</StateMessage>}
          {mine.error && !mine.isLoading && <StateMessage onRetry={mine.reload}>{mine.error}</StateMessage>}
          {!mine.isLoading && !mine.error && mine.series.length === 0 && <StateMessage>{copy.myListEmpty}</StateMessage>}
          {mine.actionError && (
            <p className="ma-error" role="alert">
              {mine.actionError}
            </p>
          )}
          <ul className="ma-list">
            {mine.series.map((activity) => {
              const name = activityName(activity, language);
              const time = activityTimeLine(activity, language);
              const busy = mine.busyId === activity.id;
              return (
                <li key={activity.id} className={`ma-item ma-item-${activity.status}`}>
                  <div className="ma-item-head">
                    <span className="ma-item-icon">
                      <ActivityIcon type={activity.type} size={20} />
                    </span>
                    <div className="ma-item-text">
                      <bdi className="ma-item-name display-name" {...nameScript(name)}>
                        {name}
                      </bdi>
                      <span className="ma-item-schedule">
                        {describeSchedule(activity.schedule, language, copy)}
                        {time && (
                          <>
                            {' · '}
                            <bdi dir="ltr">{time}</bdi>
                          </>
                        )}
                      </span>
                      {activity.place && (
                        <span className="ma-item-place" dir="auto">
                          {activity.place}
                        </span>
                      )}
                    </div>
                    <span className="ma-item-status">{statusLabel[activity.status]}</span>
                  </div>
                  {activity.status !== 'ended' && (
                    <div className="ma-item-actions">
                      <button type="button" className="ma-action" onClick={() => setSheet({ kind: 'series', activity })} disabled={busy}>
                        {copy.edit}
                      </button>
                      <button
                        type="button"
                        className="ma-action"
                        disabled={busy}
                        onClick={() => void (activity.status === 'paused' ? mine.resume(activity.id) : mine.pause(activity.id))}
                      >
                        {activity.status === 'paused' ? copy.resume : copy.pause}
                      </button>
                      <button type="button" className="ma-action ma-action-danger" disabled={busy} onClick={() => setStopping(activity)}>
                        {copy.stopSeries}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <ActivitySheet
        mode={sheet}
        today={today}
        fromQuestionnaire={[]}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          mine.reload();
        }}
      />
      <ConfirmSheet
        isOpen={stopping !== null}
        icon={<IconPlayerStop size={22} />}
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
