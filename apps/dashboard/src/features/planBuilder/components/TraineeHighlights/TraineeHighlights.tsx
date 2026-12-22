import { useId } from 'react';
import type { OnboardingAnswers } from '@sistem/types';
import { buildTraineeHighlights, fill, firstNameOf, formatPlural, highlightsSummary, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import { Icon } from '../../../../components/common/Icon/Icon';
import { useHighlightsOpen } from '../../hooks/useHighlightsOpen';
import { HighlightRow } from '../HighlightRow/HighlightRow';
import './TraineeHighlights.css';

interface TraineeHighlightsProps {
  answers: OnboardingAnswers | null | undefined;
  traineeName: string;
}

/**
 * "דגשים ל<name>" (Dec 22 redesign): a sticky banner at the top of the plan builder — her injuries first,
 * then recovery and goals, each a white row. Open by default (remembered on this device); closed, it is one
 * line ("דגשים: …"), never hidden. Nothing at all when the questionnaire gave nothing to keep in mind.
 */
export function TraineeHighlights({ answers, traineeName }: TraineeHighlightsProps) {
  const copy = useCopy(sharedCopy).coach.highlights;
  const language = useLanguage();
  const [isOpen, toggle] = useHighlightsOpen();
  const listId = useId();
  const highlights = buildTraineeHighlights(answers, language);
  if (highlights.length === 0) return null;
  const title = fill(copy.title, { name: firstNameOf(traineeName) });

  return (
    <section className={isOpen ? 'trainee-highlights trainee-highlights-open' : 'trainee-highlights'} aria-label={title}>
      <button
        type="button"
        className="trainee-highlights-head"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-label={isOpen ? `${title} · ${copy.hide}` : `${title} · ${copy.show}`}
        onClick={toggle}
      >
        <span className="trainee-highlights-icon" aria-hidden="true">
          <Icon name="alert" size="sm" />
        </span>
        {isOpen ? (
          <>
            <span className="trainee-highlights-title">
              <bdi>{title}</bdi>
            </span>
            <span className="trainee-highlights-count">{formatPlural(language, copy.count, highlights.length)}</span>
          </>
        ) : (
          <span className="trainee-highlights-summary" dir="auto">
            {highlightsSummary(highlights, language)}
          </span>
        )}
        <span className="trainee-highlights-chevron" aria-hidden="true">
          <Icon name="chevronDown" size="sm" />
        </span>
      </button>
      {isOpen && (
        <ul className="trainee-highlights-list" id={listId}>
          {highlights.map((item) => (
            <HighlightRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}
