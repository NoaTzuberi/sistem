import type { InputHTMLAttributes, ReactNode } from 'react';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityField.css';

interface ActivityFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'dir'> {
  /** The field's name: its placeholder and its accessible name. */
  label: string;
  icon: ReactNode;
  /** A time / date: numbers in Barlow, always left to right (still sitting next to the icon). */
  numeric?: boolean;
  invalid?: boolean;
}

/**
 * A row of a details card (ActivityGroup): a 32px icon tile in the type's tint, then the field right beside it on the
 * start side. Her typed text gets `dir="auto"` (Hebrew or English reads right); the row's alignment follows the app's
 * direction, so an empty field's placeholder and a typed value both sit next to the icon.
 */
export function ActivityField({ label, icon, numeric, invalid, ...input }: ActivityFieldProps) {
  // Empty: the app's direction (an empty dir="auto" field reads left to right — "?איזה אימון").
  const hasText = typeof input.value === 'string' && input.value !== '';
  return (
    <label className={'activity-field' + (numeric ? ' activity-field-numeric' : '')} data-invalid={invalid || undefined}>
      <span className="activity-field-icon">
        <LineIcon size={16}>{icon}</LineIcon>
      </span>
      <input
        className="activity-field-input"
        placeholder={label}
        aria-label={label}
        aria-invalid={invalid || undefined}
        dir={numeric ? 'ltr' : hasText ? 'auto' : undefined}
        {...input}
      />
    </label>
  );
}
