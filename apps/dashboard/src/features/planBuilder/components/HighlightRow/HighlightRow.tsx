import type { TraineeHighlight, TraineeHighlightKind } from '@sistem/shared';
import { sharedCopy, useCopy, useLineClamp } from '@sistem/shared';
import { Icon } from '../../../../components/common/Icon/Icon';
import type { IconName } from '../../../../components/common/Icon/iconPaths';
import './HighlightRow.css';

const ICONS: Record<TraineeHighlightKind, IconName> = {
  injury: 'bandage',
  recovery: 'heart',
  goal: 'target',
};

/** One "דגשים" item: a white row with its kind's icon, a small label and her words (2 lines, then "עוד"). */
export function HighlightRow({ item }: { item: TraineeHighlight }) {
  const copy = useCopy(sharedCopy).coach.highlights;
  const clamp = useLineClamp<HTMLParagraphElement>(item.value);

  return (
    <li className={`highlight-row highlight-row-${item.kind}`}>
      <span className="highlight-row-icon" aria-hidden="true">
        <Icon name={ICONS[item.kind]} size="sm" />
      </span>
      <div className="highlight-row-text">
        <span className="highlight-row-label">{item.label}</span>
        {/* Her words as she wrote them: dir="auto" lines English up on the left. */}
        <p ref={clamp.ref} className={clamp.isExpanded ? 'highlight-row-value highlight-row-value-open' : 'highlight-row-value'} dir="auto">
          {item.value}
        </p>
        {clamp.isClamped && (
          <button type="button" className="highlight-row-more" onClick={clamp.expand}>
            {copy.more}
          </button>
        )}
      </div>
    </li>
  );
}
