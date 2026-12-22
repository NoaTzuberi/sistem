import type { ButtonHTMLAttributes } from 'react';
import './SelectableChip.css';

interface SelectableChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  emoji?: string;
  /** A short helper line under the label (e.g. FODMAP's examples). */
  hint?: string;
  selected: boolean;
}

export function SelectableChip({ label, emoji, hint, selected, className, ...rest }: SelectableChipProps) {
  const classNames = ['selectable-chip', selected ? 'selectable-chip-selected' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classNames} aria-pressed={selected} {...rest}>
      {emoji && <span className="selectable-chip-emoji">{emoji}</span>}
      {/* data-label: a hidden bold copy keeps the width when the selected label turns bold. */}
      {hint ? (
        <span className="selectable-chip-text">
          <span className="selectable-chip-label" data-label={label}>
            {label}
          </span>
          <span className="selectable-chip-hint">{hint}</span>
        </span>
      ) : (
        <span className="selectable-chip-label" data-label={label}>
          {label}
        </span>
      )}
    </button>
  );
}
