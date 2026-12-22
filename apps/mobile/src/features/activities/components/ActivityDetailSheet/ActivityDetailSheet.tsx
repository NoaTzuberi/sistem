import type { ActivityOccurrence } from '@sistem/types';
import { activityName, activityTimeLine, dateFormat, useCopy, useLanguage } from '@sistem/shared';
import { BottomSheet } from '../../../../components/common/BottomSheet/BottomSheet';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import { LINE_ICONS } from '../../data/activityIcons';
import { activityColor } from '../../data/activityTypes';
import { useActivityActions } from '../../hooks/useActivityActions';
import { ActivityBadge } from '../ActivityBadge/ActivityBadge';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityDetailSheet.css';

interface ActivityDetailSheetProps {
  /** null = closed. */
  occurrence: ActivityOccurrence | null;
  today: string;
  onClose: () => void;
  onToggleDone: (occurrence: ActivityOccurrence) => void;
  onEdit: (occurrence: ActivityOccurrence) => void;
  /** A delete / stop went through: reload the week. */
  onChanged: () => void;
}

/**
 * One day of her own workout (docs/design/trainee-activities.html, screen 4): a band in its color, the day / time /
 * place rows, "סימון כבוצע", then edit, delete and (a series) stop — deletes / stop confirm first.
 */
export function ActivityDetailSheet({ occurrence, today, onClose, onToggleDone, onEdit, onChanged }: ActivityDetailSheetProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const actions = useActivityActions(occurrence, () => {
    onClose();
    onChanged();
  });

  const name = occurrence ? activityName(occurrence, language) : '';
  const day = occurrence
    ? dateFormat(language, { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${occurrence.date}T00:00:00Z`))
    : '';
  const timeLine = occurrence ? activityTimeLine(occurrence, language) : '';
  const isFuture = occurrence ? occurrence.date > today : false;

  return (
    <>
      <BottomSheet
        isOpen={occurrence !== null && actions.confirm === null}
        onClose={onClose}
        labelledBy="activity-detail-title"
        className={`activity-detail-sheet activity-color-${occurrence ? activityColor(occurrence.type) : 'ink'}`}
      >
        {occurrence && (
          <div className="activity-detail">
            <div className="activity-detail-band">
              <ActivityBadge type={occurrence.type} />
              <div className="activity-detail-heading">
                <span className="activity-detail-chip">
                  {occurrence.recurring && <LineIcon size={12}>{LINE_ICONS.repeat}</LineIcon>}
                  {copy.externalChip}
                  {occurrence.recurring && ` · ${copy.everyWeek}`}
                </span>
                <h2 className="activity-detail-title" id="activity-detail-title">
                  <bdi className="display-name" {...nameScript(name)}>
                    {name}
                  </bdi>
                </h2>
              </div>
            </div>

            <ul className="activity-detail-rows">
              <li className="activity-detail-row">
                <span className="activity-detail-row-icon">
                  <LineIcon size={16}>{LINE_ICONS.calendar}</LineIcon>
                </span>
                {day}
                {occurrence.recurring && ` · ${copy.everyWeek}`}
              </li>
              {timeLine && (
                <li className="activity-detail-row">
                  <span className="activity-detail-row-icon">
                    <LineIcon size={16}>{LINE_ICONS.clock}</LineIcon>
                  </span>
                  <bdi dir="ltr" className="activity-detail-num">
                    {timeLine}
                  </bdi>
                </li>
              )}
              {occurrence.place && (
                <li className="activity-detail-row">
                  <span className="activity-detail-row-icon">
                    <LineIcon size={16}>{LINE_ICONS.pin}</LineIcon>
                  </span>
                  <bdi dir="auto">{occurrence.place}</bdi>
                </li>
              )}
              {occurrence.note && (
                <li className="activity-detail-row activity-detail-note">
                  <span className="activity-detail-row-icon">
                    <LineIcon size={16}>{LINE_ICONS.note}</LineIcon>
                  </span>
                  <span dir="auto">{occurrence.note}</span>
                </li>
              )}
            </ul>

            <button
              type="button"
              className="activity-detail-done"
              aria-pressed={occurrence.done}
              disabled={isFuture}
              onClick={() => onToggleDone(occurrence)}
            >
              <LineIcon size={18}>{LINE_ICONS.check}</LineIcon>
              {occurrence.done ? copy.markNotDone : copy.markDone}
            </button>
            {isFuture && <p className="activity-detail-hint">{copy.doneFutureHint}</p>}

            <div className="activity-detail-actions">
              <button type="button" className="activity-detail-action" onClick={() => onEdit(occurrence)}>
                <span className="activity-detail-action-icon">
                  <LineIcon size={20}>{LINE_ICONS.pencil}</LineIcon>
                </span>
                {copy.edit}
              </button>
              <button type="button" className="activity-detail-action activity-detail-danger" onClick={actions.askDelete}>
                <span className="activity-detail-action-icon">
                  <LineIcon size={20}>{LINE_ICONS.trash}</LineIcon>
                </span>
                {copy.delete}
              </button>
              {occurrence.recurring && (
                <button type="button" className="activity-detail-action activity-detail-danger" onClick={actions.askStop}>
                  <span className="activity-detail-action-icon">
                    <LineIcon size={20}>{LINE_ICONS.stop}</LineIcon>
                  </span>
                  {copy.stopSeries}
                </button>
              )}
            </div>
          </div>
        )}
      </BottomSheet>

      <ConfirmSheet
        isOpen={actions.confirm === 'deleteScope'}
        tone="destructive"
        icon={<LineIcon size={22}>{LINE_ICONS.trash}</LineIcon>}
        title={copy.deleteScopeTitle}
        message={actions.error ?? undefined}
        confirmLabel={copy.deleteOnlyThis}
        onConfirm={() => void actions.deleteThisDay()}
        secondary={{ label: copy.deleteSeries, onClick: actions.askDeleteSeries, tone: 'destructive' }}
        cancelLabel={copy.cancel}
        onCancel={actions.cancel}
        isWorking={actions.isWorking}
      />
      <ConfirmSheet
        isOpen={actions.confirm === 'deleteOnce'}
        tone="destructive"
        icon={<LineIcon size={22}>{LINE_ICONS.trash}</LineIcon>}
        title={copy.deleteOnceTitle}
        message={actions.error ?? copy.deleteOnceText}
        confirmLabel={copy.deleteConfirm}
        onConfirm={() => void actions.deleteThisDay()}
        cancelLabel={copy.cancel}
        onCancel={actions.cancel}
        isWorking={actions.isWorking}
      />
      <ConfirmSheet
        isOpen={actions.confirm === 'deleteSeries'}
        tone="destructive"
        icon={<LineIcon size={22}>{LINE_ICONS.trash}</LineIcon>}
        title={copy.deleteSeriesConfirmTitle}
        message={actions.error ?? copy.deleteSeriesConfirmText}
        confirmLabel={copy.deleteConfirm}
        onConfirm={() => void actions.deleteWhole()}
        cancelLabel={copy.cancel}
        onCancel={actions.cancel}
        isWorking={actions.isWorking}
      />
      <ConfirmSheet
        isOpen={actions.confirm === 'stop'}
        icon={<LineIcon size={22}>{LINE_ICONS.stop}</LineIcon>}
        title={copy.stopTitle}
        message={actions.error ?? copy.stopText}
        confirmLabel={copy.stopConfirm}
        onConfirm={() => void actions.stop()}
        cancelLabel={copy.cancel}
        onCancel={actions.cancel}
        isWorking={actions.isWorking}
      />
    </>
  );
}
