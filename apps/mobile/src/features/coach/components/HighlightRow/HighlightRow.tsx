import type { ComponentType } from 'react';
import { IconBandage, IconHeart, IconTarget } from '@tabler/icons-react';
import type { TraineeHighlight, TraineeHighlightKind } from '@sistem/shared';
import { sharedCopy, useCopy, useLineClamp } from '@sistem/shared';
import './HighlightRow.css';

const ICONS: Record<TraineeHighlightKind, ComponentType<{ size?: number; stroke?: number }>> = {
  injury: IconBandage,
  recovery: IconHeart,
  goal: IconTarget,
};

/** One "דגשים" item: a white row with its kind's icon, a small label and her words (2 lines, then "עוד"). */
export function HighlightRow({ item }: { item: TraineeHighlight }) {
  const copy = useCopy(sharedCopy).coach.highlights;
  const clamp = useLineClamp<HTMLParagraphElement>(item.value);
  const KindIcon = ICONS[item.kind];

  return (
    <li className={`highlight-row highlight-row-${item.kind}`}>
      <span className="highlight-row-icon" aria-hidden="true">
        <KindIcon size={16} stroke={2} />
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
