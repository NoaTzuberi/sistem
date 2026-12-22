import type { ActivityOccurrence } from '@sistem/types';
import { activityName, activityTimeLine, dateFormat, useCopy, useLanguage } from '@sistem/shared';
import { IconCheck, IconPencil, IconPlayerStop, IconRepeat, IconTrash } from '@tabler/icons-react';
import { BottomSheet } from '../../../../components/common/BottomSheet/BottomSheet';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { nameScript } from '../../../workouts/data/weekPlanDisplay';
import { activitiesCopy } from '../../copy';
import { useActivityActions } from '../../hooks/useActivityActions';
import { ActivityIcon } from '../ActivityIcon/ActivityIcon';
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

/** One day of her activity: its details, "mark as done", edit, delete and (a series) stop — deletes / stop confirm first. */
export function ActivityDetailSheet({ occurrence, today, onClose, onToggleDone, onEdit, onChanged }: ActivityDetailSheetProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const actions = useActivityActions(occurrence, () => {
    onClose();
    onChanged();
  });

  const name = occurrence ? activityName(occurrence, language) : '';
  const when = occurrence
    ? dateFormat(language, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${occurrence.date}T00:00:00Z`))
    : '';
  const timeLine = occurrence ? activityTimeLine(occurrence, language) : '';
  const isFuture = occurrence ? occurrence.date > today : false;

  return (
    <>
      <BottomSheet isOpen={occurrence !== null && actions.confirm === null} onClose={onClose} labelledBy="activity-detail-title">
        {occurrence && (
          <div className="activity-detail">
            <div className="activity-detail-head">
              <span className="activity-detail-icon">
                <ActivityIcon type={occurrence.type} size={22} />
              </span>
              <span className="activity-detail-chip">
                {copy.externalChip}
                {occurrence.recurring && <IconRepeat size={12} stroke={2.4} aria-label={copy.recurringAria} />}
              </span>
            </div>
            <h2 className="activity-detail-title" id="activity-detail-title">
              <bdi className="display-name" {...nameScript(name)}>
                {name}
              </bdi>
            </h2>
            <p className="activity-detail-when">
              {when}
              {timeLine && (
                <>
                  {' · '}
                  <bdi dir="ltr">{timeLine}</bdi>
                </>
              )}
            </p>
            {occurrence.place && (
              <p className="activity-detail-line" dir="auto">
                {occurrence.place}
              </p>
            )}
            {occurrence.note && (
              <p className="activity-detail-note" dir="auto">
                {occurrence.note}
              </p>
            )}

            <button
              type="button"
              className="activity-detail-done"
              aria-pressed={occurrence.done}
              disabled={isFuture}
              onClick={() => onToggleDone(occurrence)}
            >
              <IconCheck size={18} stroke={2.6} aria-hidden="true" />
              {occurrence.done ? copy.markNotDone : copy.markDone}
            </button>
            {isFuture && <p className="activity-detail-hint">{copy.doneFutureHint}</p>}

            <div className="activity-detail-actions">
              <button type="button" className="activity-detail-action" onClick={() => onEdit(occurrence)}>
                <IconPencil size={18} aria-hidden="true" />
                {copy.edit}
              </button>
              <button type="button" className="activity-detail-action activity-detail-danger" onClick={actions.askDelete}>
                <IconTrash size={18} aria-hidden="true" />
                {copy.delete}
              </button>
              {occurrence.recurring && (
                <button type="button" className="activity-detail-action" onClick={actions.askStop}>
                  <IconPlayerStop size={18} aria-hidden="true" />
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
        icon={<IconTrash size={22} />}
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
        icon={<IconTrash size={22} />}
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
        icon={<IconTrash size={22} />}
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
        icon={<IconPlayerStop size={22} />}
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
