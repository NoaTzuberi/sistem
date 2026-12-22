import type { ActivityTypeId } from '@sistem/types';
import { activityTypeLabel, fill, useCopy, useLanguage } from '@sistem/shared';
import { BottomSheet } from '../../../../components/common/BottomSheet/BottomSheet';
import { ConfirmSheet } from '../../../../components/common/ConfirmSheet/ConfirmSheet';
import { SegmentedControl } from '../../../profile/components/SegmentedControl/SegmentedControl';
import { activitiesCopy } from '../../copy';
import { toggleDuration, toggleWeekday } from '../../data/activityForm';
import type { ActivityFrequency, ActivitySheetMode } from '../../data/activityForm';
import { ACTIVITY_ICONS, LINE_ICONS } from '../../data/activityIcons';
import { activityColor } from '../../data/activityTypes';
import { useActivityEditor } from '../../hooks/useActivityEditor';
import { ActivityBadge } from '../ActivityBadge/ActivityBadge';
import { ActivityField } from '../ActivityField/ActivityField';
import { ActivityTypePicker } from '../ActivityTypePicker/ActivityTypePicker';
import { DurationChips } from '../DurationChips/DurationChips';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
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
 * Add / edit one of her own workouts in two steps (docs/design/trainee-activities.html, screens 2–3): "איזה אימון?"
 * (colored tiles) → the details (the chosen type on a tinted hero with "החלפה", name, place, time + duration chips,
 * note, and — adding or editing a whole series — one-time / recurring with its days and an optional end). Editing a
 * day of a series asks "only this time" / "from now on" on save.
 */
export function ActivitySheet({ mode, today, fromQuestionnaire, onClose, onSaved }: ActivitySheetProps) {
  const copy = useCopy(activitiesCopy);
  const language = useLanguage();
  const editor = useActivityEditor(mode, today, onSaved);
  const { form, update, problem, step } = editor;
  const isCreate = mode?.kind === 'create';
  const showSchedule = isCreate || mode?.kind === 'series';
  const type = form.type ?? 'other';

  const footer =
    step === 'details' ? (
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
    ) : undefined;

  return (
    <>
      <BottomSheet
        isOpen={mode !== null && !editor.askScope}
        onClose={onClose}
        labelledBy={step === 'type' ? 'activity-pick-title' : 'activity-hero-name'}
        footer={footer}
        className="activity-sheet"
      >
        <div className="activity-sheet-content" data-activity-color={activityColor(type)}>
          {isCreate && (
            <div className="activity-steps" role="img" aria-label={fill(copy.stepOf, { step: step === 'type' ? 1 : 2 })}>
              <span className="activity-step" data-on />
              <span className="activity-step" data-on={step === 'details' || undefined} />
            </div>
          )}

          {step === 'type' ? (
            <div className="activity-sheet-step" key="type">
              <h2 className="activity-sheet-title display-title" id="activity-pick-title">
                {copy.pickTitle}
              </h2>
              {problem === 'type' && <p className="activity-sheet-problem">{copy.pickType}</p>}
              <ActivityTypePicker value={form.type} fromQuestionnaire={fromQuestionnaire} onChoose={editor.chooseType} labelledBy="activity-pick-title" />
            </div>
          ) : (
            <div className="activity-sheet-step" key="details">
              <div className="activity-hero">
                <ActivityBadge type={type} />
                <div className="activity-hero-text">
                  <span className="activity-hero-label">{isCreate ? copy.heroLabel : copy.editTitle}</span>
                  <h2 className="activity-hero-name display-title" id="activity-hero-name">
                    {activityTypeLabel(type, language)}
                  </h2>
                </div>
                <button type="button" className="activity-hero-change" onClick={editor.backToTypes}>
                  {copy.change}
                </button>
              </div>

              <div className="activity-sheet-fields">
                {form.type === 'other' && (
                  <ActivityField
                    label={copy.otherLabel}
                    icon={ACTIVITY_ICONS.other}
                    value={form.customType}
                    maxLength={40}
                    dir="auto"
                    invalid={problem === 'customType'}
                    onChange={(event) => update({ customType: event.target.value })}
                  />
                )}
                <ActivityField label={copy.nameLabel} icon={LINE_ICONS.pencil} value={form.title} maxLength={40} dir="auto" onChange={(event) => update({ title: event.target.value })} />
                <ActivityField label={copy.placeLabel} icon={LINE_ICONS.pin} value={form.place} maxLength={60} dir="auto" onChange={(event) => update({ place: event.target.value })} />
              </div>

              <p className="activity-sheet-label" id="activity-time-label">
                {copy.timeSection}
              </p>
              <div className="activity-sheet-fields">
                <ActivityField label={copy.timeLabel} icon={LINE_ICONS.clock} type="time" numeric value={form.time} onChange={(event) => update({ time: event.target.value })} />
                <DurationChips value={form.duration} labelledBy="activity-time-label" onToggle={(minutes) => update({ duration: toggleDuration(form.duration, minutes) })} />
              </div>

              {showSchedule && isCreate && (
                <>
                  <p className="activity-sheet-label">{copy.frequencyLabel}</p>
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
                </>
              )}

              {showSchedule && form.frequency === 'once' && (
                <>
                  <p className="activity-sheet-label">{copy.dateLabel}</p>
                  <ActivityField label={copy.dateLabel} icon={LINE_ICONS.calendar} type="date" value={form.date} onChange={(event) => event.target.value && update({ date: event.target.value })} />
                </>
              )}

              {showSchedule && form.frequency === 'weekly' && (
                <>
                  <p className="activity-sheet-label" id="activity-days-label">
                    {copy.daysLabel}
                  </p>
                  <WeekdayChips
                    value={form.weekdays}
                    onToggle={(day) => update({ weekdays: toggleWeekday(form.weekdays, day) })}
                    labelledBy="activity-days-label"
                    invalid={problem === 'days'}
                  />
                  {problem === 'days' && <p className="activity-sheet-problem">{copy.pickDays}</p>}
                  {editor.showEndDate ? (
                    <div className="activity-sheet-end">
                      <ActivityField
                        label={copy.endDateLabel}
                        icon={LINE_ICONS.calendar}
                        type="date"
                        min={form.date}
                        value={form.endDate}
                        onChange={(event) => update({ endDate: event.target.value })}
                      />
                    </div>
                  ) : (
                    <button type="button" className="activity-sheet-more" onClick={editor.openEndDate}>
                      <LineIcon size={16}>{LINE_ICONS.plus}</LineIcon>
                      {copy.endDateLabel}
                    </button>
                  )}
                </>
              )}

              <div className="activity-sheet-fields activity-sheet-note">
                <ActivityField label={copy.noteLabel} icon={LINE_ICONS.note} value={form.note} maxLength={300} dir="auto" onChange={(event) => update({ note: event.target.value })} />
              </div>
            </div>
          )}
        </div>
      </BottomSheet>

      <ConfirmSheet
        isOpen={editor.askScope}
        icon={<LineIcon size={22}>{LINE_ICONS.repeat}</LineIcon>}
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
