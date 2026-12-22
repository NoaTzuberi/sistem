import type { InputHTMLAttributes, ReactNode } from 'react';
import { LineIcon } from '../ActivityIcon/ActivityIcon';
import './ActivityField.css';

interface ActivityFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  /** The field's name: its placeholder and its accessible name. */
  label: string;
  icon: ReactNode;
  /** Numbers (a time) in Barlow. */
  numeric?: boolean;
  invalid?: boolean;
}

/** A soft field row with its icon (the details step, docs/design/trainee-activities.html screen 3). */
export function ActivityField({ label, icon, numeric, invalid, ...input }: ActivityFieldProps) {
  return (
    <label className={'activity-field' + (numeric ? ' activity-field-numeric' : '')} data-invalid={invalid || undefined}>
      <LineIcon size={18} className="activity-field-icon">
        {icon}
      </LineIcon>
      <input className="activity-field-input" placeholder={label} aria-label={label} aria-invalid={invalid || undefined} {...input} />
    </label>
  );
}
