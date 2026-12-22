import { useRef } from 'react';
import type { WorkoutLog } from '@sistem/types';
import { IconCamera, IconPlus } from '@tabler/icons-react';
import { fill, formatDateOnly, todayInTimezone, useCopy, useLanguage } from '@sistem/shared';
import { PrivatePhoto } from '../../../../components/common/PrivatePhoto/PrivatePhoto';
import { usePumpPhotoUpload } from '../../hooks/usePumpPhotoUpload';
import { workoutCopy } from '../../copy';
import './PumpPhotoCard.css';

interface PumpPhotoCardProps {
  log: WorkoutLog;
  timeZone: string;
  onLogChange: (log: WorkoutLog) => void;
  onLinkExpired: () => void;
}

/**
 * The Daily Pump on the log page: no photo → a soft pink card with a camera tile and a pink "הוספת תמונה" pill (the
 * phone's own camera / gallery picker); with a photo → the photo (radius 16) and its date.
 */
export function PumpPhotoCard({ log, timeZone, onLogChange, onLinkExpired }: PumpPhotoCardProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = usePumpPhotoUpload(log, onLogChange);
  const canAdd = log.status === 'completed';

  if (log.pumpPhoto) {
    return (
      <section className="pump-card pump-card-photo" aria-label={copy.pumpPhoto.title}>
        <PrivatePhoto photo={log.pumpPhoto} alt={copy.pumpPhoto.alt} openLabel={copy.pumpPhoto.open} closeLabel={copy.summary.close} onLinkExpired={onLinkExpired} />
        <span className="pump-card-date">
          {copy.pumpPhoto.title} · {formatDateOnly(todayInTimezone(timeZone, new Date(log.pumpPhoto.uploadedAt)), language)}
        </span>
      </section>
    );
  }

  return (
    <section className="pump-card" aria-labelledby="pump-card-title">
      <span className="pump-card-icon" aria-hidden="true">
        <IconCamera size={20} stroke={2} />
      </span>
      <span className="pump-card-text">
        <span className="pump-card-title" id="pump-card-title">
          {copy.pumpPhoto.title}
        </span>
        <span className="pump-card-hint">{canAdd ? copy.log.photoHint : copy.pumpPhoto.noPhoto}</span>
        {upload.error && (
          <span className="pump-card-error" role="alert">
            {upload.error}
          </span>
        )}
      </span>
      {canAdd && (
        <>
          <button type="button" className="pump-card-add" onClick={() => inputRef.current?.click()} disabled={upload.isBusy} aria-busy={upload.isBusy || undefined}>
            {upload.isBusy ? (
              fill(copy.pumpPhoto.uploading, { percent: upload.percent ?? 0 })
            ) : (
              <>
                <IconPlus size={14} stroke={2.6} aria-hidden="true" />
                {copy.log.addPhoto}
              </>
            )}
          </button>
          <input ref={inputRef} className="pump-card-input" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(event) => void upload.onPick(event)} />
        </>
      )}
    </section>
  );
}
