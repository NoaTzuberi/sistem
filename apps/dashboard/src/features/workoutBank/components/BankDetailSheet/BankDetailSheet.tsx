import { bodyIconForSubcategory, fill, useCopy, useLanguage } from '@sistem/shared';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import { Icon } from '../../../../components/common/Icon/Icon';
import { SideSheet } from '../../../../components/common/SideSheet/SideSheet';
import { StateLine } from '../../../../components/common/StateLine/StateLine';
import { Switch } from '../../../../components/common/Switch/Switch';
import { typeTone } from '../../data/bankTones';
import { displayTitle, exerciseNumbers, placeAndLevel } from '../../data/bankText';
import type { BankTemplateState } from '../../hooks/useBankTemplate';
import { BankCircuitCard } from '../BankCircuitCard/BankCircuitCard';
import { BankExerciseCard } from '../BankExerciseCard/BankExerciseCard';
import { workoutBankCopy } from '../../copy';
import '../../bankTones.css';
import './BankDetailSheet.css';

interface BankDetailSheetProps {
  isOpen: boolean;
  detail: BankTemplateState;
  isAdmin: boolean;
  onClose: () => void;
  /** "הוספה לאימון" (with the warm-up when it is on). */
  onAdd: (withWarmup: boolean) => void;
  onDuplicate: () => void;
  onDelete?: () => void;
}

/** A bank workout: the tinted hero with 3 stats, the warm-up switch, the exercises (or the circuit), the sticky actions. */
export function BankDetailSheet({ isOpen, detail, isAdmin, onClose, onAdd, onDuplicate, onDelete }: BankDetailSheetProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const { template } = detail;
  const exercises = template?.workout.exercises ?? [];
  const numbers = exerciseNumbers(exercises);
  const isCircuit = template?.circuit && template.circuit.kind !== 'warmup';
  const warmupStations = template?.warmup?.workout.exercises ?? [];
  const warmupMinutes = Math.round(warmupStations.reduce((sum, station) => sum + (station.durationSec ?? 0) * station.sets, 0) / 60);

  const hero = template ? (
    <div className="bank-detail-hero" data-bank-tone={typeTone(template.subcategory)}>
      <span className="bank-detail-icon">
        <BodyIcon name={bodyIconForSubcategory(template.subcategory) ?? 'full'} size="xl" />
      </span>
      {template.kicker && (
        <span className="bank-detail-kicker" dir="auto">
          {template.kicker}
        </span>
      )}
      <h3 className="bank-detail-title" dir="auto">
        {displayTitle(template)}
      </h3>
      <p className="bank-detail-line">{placeAndLevel(template, language)}</p>
      {template.description && (
        <p className="bank-detail-description" dir="auto">
          {template.description}
        </p>
      )}
      <div className="bank-detail-stats">
        <div className="bank-detail-stat">
          <b>{template.exerciseCount}</b>
          <small>{copy.stats.exercises}</small>
        </div>
        <div className="bank-detail-stat">
          <b>{template.durationMin ?? '–'}</b>
          <small>{copy.stats.minutes}</small>
        </div>
        <div className="bank-detail-stat">
          <b>{template.setCount}</b>
          <small>{copy.stats.sets}</small>
        </div>
      </div>
    </div>
  ) : (
    <div className="bank-detail-hero" data-bank-tone="all">
      <StateLine error={detail.error} onRetry={detail.reload} />
    </div>
  );

  return (
    <SideSheet
      isOpen={isOpen}
      onClose={onClose}
      title={template?.title ?? copy.title}
      hero={hero}
      className="bank-detail-sheet"
      footer={
        template && (
          <div className="bank-detail-foot">
            <button className="bank-detail-add" type="button" disabled={detail.isBusy} onClick={() => onAdd(detail.withWarmup)}>
              <Icon name="plus" size="sm" />
              {copy.addToWorkout}
            </button>
            <button className="bank-detail-duplicate" type="button" disabled={detail.isBusy} onClick={onDuplicate}>
              <Icon name="copy" size="sm" />
              {copy.duplicate}
            </button>
          </div>
        )
      }
    >
      {template && (
        <div className="bank-detail-body" data-bank-tone={typeTone(template.subcategory)}>
          {detail.actionError && (
            <p className="bank-detail-error" role="alert">
              {detail.actionError}
            </p>
          )}
          {isAdmin && template.scope === 'system' && (
            <div className="bank-detail-admin">
              {template.status === 'draft' && <p className="bank-detail-admin-note">{copy.adminDraftNote}</p>}
              <button
                className="bank-detail-admin-button"
                type="button"
                disabled={detail.isBusy}
                onClick={() => void detail.setStatus(template.status === 'draft' ? 'published' : 'draft')}
              >
                {template.status === 'draft' ? copy.publish : copy.unpublish}
              </button>
              {template.review && template.review.length > 0 && (
                <details className="bank-detail-review">
                  <summary>{copy.reviewTitle}</summary>
                  <ul>
                    {template.review.map((item) => (
                      <li key={`${item.row}${item.sheetName}`} dir="auto">
                        {fill(copy.reviewLine, { row: item.row, name: item.sheetName, chosen: item.chosen })}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}

          {template.warmup && (
            <div className="bank-detail-warmup">
              <span className="bank-detail-warmup-icon">
                <BodyIcon name="warmup" />
              </span>
              <div className="bank-detail-warmup-text">
                <b>{copy.warmupTitle}</b>
                <small>{fill(copy.warmupHint, { minutes: warmupMinutes, count: warmupStations.length })}</small>
              </div>
              <Switch checked={detail.withWarmup} label={<span className="visually-hidden">{copy.warmupSwitch}</span>} onChange={detail.toggleWarmup} />
            </div>
          )}

          <h4 className="bank-detail-section">{copy.exercisesTitle}</h4>
          {isCircuit && template.circuit ? (
            <BankCircuitCard circuit={template.circuit} stations={exercises} />
          ) : (
            <ol className="bank-detail-exercises">
              {exercises.map((exercise, index) => (
                <BankExerciseCard key={exercise.id} exercise={exercise} number={numbers[index]} />
              ))}
            </ol>
          )}

          {onDelete && template.scope === 'coach' && (
            <button className="bank-detail-delete" type="button" disabled={detail.isBusy} onClick={onDelete}>
              <Icon name="trash" size="sm" />
              {copy.deleteMine}
            </button>
          )}
        </div>
      )}
    </SideSheet>
  );
}
