import { useCopy } from '@sistem/shared';
import { authCopy } from '../../copy';
import './RememberMeField.css';

interface RememberMeFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** "זכור אותי" under the password — on by default: the app opens straight in for 90 days from the last use. */
export function RememberMeField({ checked, onChange }: RememberMeFieldProps) {
  const copy = useCopy(authCopy);
  return (
    <label className="remember-me">
      <input className="remember-me-input" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="remember-me-text">
        <span className="remember-me-label">{copy.rememberMe}</span>
        <span className="remember-me-hint">{copy.rememberMeHint}</span>
      </span>
    </label>
  );
}
