import { useId } from 'react';
import type { OnboardingAnswers } from '@sistem/types';
import { buildTraineeHighlights, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import { useHighlightsOpen } from '../../hooks/useHighlightsOpen';
import './TraineeHighlights.css';

interface TraineeHighlightsProps {
  answers: OnboardingAnswers | null | undefined;
}

/**
 * "דגשים" (Dec 22): her injuries / limitations and the questionnaire notes that matter while building a plan,
 * always at the top, collapsible (remembered on this device). Her words exactly as written.
 */
export function TraineeHighlights({ answers }: TraineeHighlightsProps) {
  const copy = useCopy(sharedCopy).coach.highlights;
  const language = useLanguage();
  const [isOpen, toggle] = useHighlightsOpen();
  const bodyId = useId();
  const highlights = buildTraineeHighlights(answers, language);
  const importantCount = highlights.filter((item) => item.important).length;

  return (
    <section className="trainee-highlights" aria-label={copy.title}>
      <button type="button" className="trainee-highlights-toggle" aria-expanded={isOpen} aria-controls={bodyId} onClick={toggle}>
        <span className="trainee-highlights-title">{copy.title}</span>
        {importantCount > 0 && <span className="trainee-highlights-badge">{copy.important}</span>}
        <span className="trainee-highlights-action">{isOpen ? copy.hide : copy.show}</span>
        <span className={isOpen ? 'trainee-highlights-chevron trainee-highlights-chevron-open' : 'trainee-highlights-chevron'} aria-hidden="true" />
      </button>
      <div className={isOpen ? 'trainee-highlights-body trainee-highlights-body-open' : 'trainee-highlights-body'} id={bodyId} hidden={!isOpen}>
        {highlights.length === 0 ? (
          <p className="trainee-highlights-none">{copy.none}</p>
        ) : (
          <dl className="trainee-highlights-list">
            {highlights.map((item) => (
              <div key={item.id} className={item.important ? 'trainee-highlights-row trainee-highlights-row-important' : 'trainee-highlights-row'}>
                <dt>{item.label}</dt>
                <dd dir="auto">{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
