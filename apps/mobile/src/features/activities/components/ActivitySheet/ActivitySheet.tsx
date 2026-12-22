import type { ActivityTypeId } from '@sistem/types';
import { useCopy } from '@sistem/shared';
import { IconRepeat } from '@tabler/icons-react';
import { BottomSheet } from '../../../../components/common/BottomSheet/BottomSheet';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { Input } from '../../../../components/common/Input/Input';
import { SegmentedControl } from '../../../profile/components/SegmentedControl/SegmentedControl';
import { activitiesCopy } from '../../copy';
import { toggleWeekday } from '../../data/activityForm';
import type { ActivityFrequency, ActivitySheetMode } from '../../data/activityForm';
import { useActivityEditor } from '../../hooks/useActivityEditor';
import { ActivityTypeChips } from '../ActivityTypeChips/ActivityTypeChips';
import { WeekdayChips } from '../WeekdayChips/WeekdayChips';
import './ActivitySheet.css';

interface ActivitySheetProps {
  /** null = closed. */
  mode: ActivitySheetMode | null;
  today: string;
  fromQuestionnaire: readonly ActivityTypeId[];
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Add / edit one of her activities (Dec 22): type chips (her questionnaire's first), optional name, place, time,
 * duration and note, and — when adding or editing a whole series — one-time (a date) or recurring (days + an optional
 * end). Editing a day of a series asks "only this time" / "from now on" on save.
 */
export function ActivitySheet({ mode, today, fromQuestionnaire, onClose, onSaved }: ActivitySheetProps) {
  const copy = useCopy(activitiesCopy);
  const editor = useActivityEditor(mode, today, onSaved);
  const { form, update, problem } = editor;
  const showSchedule = mode?.kind === 'create' || mode?.kind === 'series';
  const canChooseFrequency = mode?.kind === 'create';

  const footer = (
    <div className="activity-sheet-footer">
      {editor.error && (
        <p className="activity-sheet-error" role="alert">
          {editor.error}
        </p>
      )}
      <button type="button" className="activity-sheet-save" onClick={editor.submit} disabled={editor.isSaving} aria-busy={editor.isSaving || undefined}>
        {copy.save}
      </button>
    </div>
  );

  return (
    <>
      <BottomSheet isOpen={mode !== null && !editor.askScope} onClose={onClose} labelledBy="activity-sheet-title" footer={footer}>
        <h2 className="activity-sheet-title display-title" id="activity-sheet-title">
          {mode?.kind === 'create' ? copy.addTitle : copy.editTitle}
        </h2>

        <div className="activity-sheet-fields">
          <div className="activity-sheet-field">
            <span className="activity-sheet-label" id="activity-type-label">
              {copy.typeLabel}
            </span>
            <ActivityTypeChips
              value={form.type}
              fromQuestionnaire={fromQuestionnaire}
              onChange={(type) => update({ type })}
              labelledBy="activity-type-label"
              invalid={problem === 'type'}
            />
            {problem === 'type' && <p className="activity-sheet-problem">{copy.pickType}</p>}
          </div>

          {form.type === 'other' && (
            <Input
              label={copy.otherPlaceholder}
              value={form.customType}
              maxLength={40}
              dir="auto"
              onChange={(event) => update({ customType: event.target.value })}
              error={problem === 'customType' ? copy.otherPlaceholder : undefined}
            />
          )}

          <Input label={copy.nameLabel} value={form.title} maxLength={40} dir="auto" onChange={(event) => update({ title: event.target.value })} />
          <Input label={copy.placeLabel} value={form.place} maxLength={60} dir="auto" onChange={(event) => update({ place: event.target.value })} />
          <div className="activity-sheet-pair">
            <Input label={copy.timeLabel} type="time" value={form.time} onChange={(event) => update({ time: event.target.value })} />
            <Input
              label={copy.durationLabel}
              inputMode="numeric"
              value={form.duration}
              onChange={(event) => update({ duration: event.target.value.replace(/\D/g, '').slice(0, 3) })}
            />
          </div>
          <Input label={copy.noteLabel} value={form.note} maxLength={300} dir="auto" onChange={(event) => update({ note: event.target.value })} />

          {showSchedule && (
            <div className="activity-sheet-field">
              <span className="activity-sheet-label">{copy.frequencyLabel}</span>
              {canChooseFrequency ? (
                <SegmentedControl<ActivityFrequency>
                  block
                  label={copy.frequencyLabel}
                  options={[
                    { value: 'once', label: copy.once },
                    { value: 'weekly', label: copy.recurring },
                  ]}
                  value={form.frequency}
                  onChange={(frequency) => update({ frequency })}
                />
              ) : (
                <p className="activity-sheet-fixed">
                  {form.frequency === 'weekly' && <IconRepeat size={14} aria-hidden="true" />}
                  {form.frequency === 'weekly' ? copy.recurring : copy.once}
                </p>
              )}
            </div>
          )}

          {showSchedule && form.frequency === 'once' && (
            <Input label={copy.dateLabel} type="date" value={form.date} onChange={(event) => event.target.value && update({ date: event.target.value })} />
          )}

          {showSchedule && form.frequency === 'weekly' && (
            <>
              <div className="activity-sheet-field">
                <span className="activity-sheet-label" id="activity-days-label">
                  {copy.daysLabel}
                </span>
                <WeekdayChips
                  value={form.weekdays}
                  onToggle={(day) => update({ weekdays: toggleWeekday(form.weekdays, day) })}
                  labelledBy="activity-days-label"
                  invalid={problem === 'days'}
                />
                {problem === 'days' && <p className="activity-sheet-problem">{copy.pickDays}</p>}
              </div>
              <Input
                label={copy.endDateLabel}
                type="date"
                min={form.date}
                value={form.endDate}
                onChange={(event) => update({ endDate: event.target.value })}
              />
            </>
          )}
        </div>
      </BottomSheet>

      <ConfirmSheet
        isOpen={editor.askScope}
        icon={<IconRepeat size={22} />}
        title={copy.editScopeTitle}
        confirmLabel={copy.editOnlyThis}
        onConfirm={() => editor.saveWithScope('once')}
        secondary={{ label: copy.editFromNow, onClick: () => editor.saveWithScope('following') }}
        cancelLabel={copy.cancel}
        onCancel={editor.cancelScope}
        isWorking={editor.isSaving}
      />
    </>
  );
}
