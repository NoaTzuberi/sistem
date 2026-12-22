import type { CSSProperties } from 'react';
import type { WorkoutLog } from '@sistem/types';
import { fill, formatDateTime, formatNumber, useCopy, useLanguage } from '@sistem/shared';
import { BackButton } from '../BackButton/BackButton';
import { logChips, logProgress } from '../../data/logPage';
import { nameScript } from '../../data/weekPlanDisplay';
import { workoutCopy } from '../../copy';
import './LogStage.css';

const RING_RADIUS = 40;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * The log page's pink stage (the player's: gradient + grain, full bleed): back, the date, the workout's name, its
 * status chips and a ring of sets done / planned that draws in.
 */
export function LogStage({ log }: { log: WorkoutLog }) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const progress = logProgress(log);
  const chipLabel = { free: copy.history.tagFree, partial: copy.history.tagPartial, done: copy.log.statusDone };
  return (
    <header className="log-stage">
      <div className="log-stage-top">
        <BackButton variant="stage" />
      </div>
      <div className="log-stage-main">
        <div className="log-stage-text">
          <span className="log-stage-date">{formatDateTime(log.finishedAt ?? log.startedAt, language)}</span>
          <h1 className="log-stage-name display-title">
            <bdi className="display-name" {...nameScript(log.workoutTitle)}>
              {log.workoutTitle}
            </bdi>
          </h1>
          <span className="log-stage-chips">
            {logChips(log).map((chip) => (
              <span key={chip} className="log-stage-chip">
                {chipLabel[chip]}
              </span>
            ))}
          </span>
        </div>
        {progress.total > 0 && (
          <div className="log-stage-ring" role="img" aria-label={fill(copy.log.ringLabel, { done: progress.done, total: progress.total })}>
            <svg viewBox="0 0 92 92" aria-hidden="true">
              <circle className="log-stage-ring-track" cx="46" cy="46" r={RING_RADIUS} />
              <circle
                className="log-stage-ring-value"
                cx="46"
                cy="46"
                r={RING_RADIUS}
                strokeDasharray={RING_LENGTH}
                style={{ '--ring-offset': RING_LENGTH * (1 - progress.ratio), '--ring-length': RING_LENGTH } as CSSProperties}
              />
            </svg>
            <span className="log-stage-ring-text" aria-hidden="true">
              <b>
                <bdi dir="ltr">{formatNumber(Math.round(progress.ratio * 100), language)}%</bdi>
              </b>
              <small>
                <bdi dir="ltr">
                  {progress.done}/{progress.total}
                </bdi>
              </small>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
