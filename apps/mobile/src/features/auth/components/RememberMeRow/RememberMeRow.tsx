import { Link } from 'react-router-dom';
import './RememberMeRow.css';

interface RememberMeRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  forgotLabel: string;
  forgotTo: string;
  /** Router state for the forgot screen (the email typed so far). */
  forgotState?: unknown;
}

/**
 * One row under the password (Dec 22): "להישאר מחוברת" — a real checkbox, drawn as a soft rounded box
 * (pink + a white check when on) — and "שכחתי סיסמה" on the end side. The whole label is the tap target.
 */
export function RememberMeRow({ checked, onChange, label, forgotLabel, forgotTo, forgotState }: RememberMeRowProps) {
  return (
    <div className="remember-row">
      <label className="remember-row-check">
        <input className="remember-row-input" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="remember-row-box" aria-hidden="true">
          <svg className="remember-row-tick" viewBox="0 0 24 24" fill="none">
            <path d="m6 12.5 4 4 8-9" pathLength="1" />
          </svg>
        </span>
        <span className="remember-row-label">{label}</span>
      </label>
      <Link className="remember-row-forgot" to={forgotTo} state={forgotState}>
        {forgotLabel}
      </Link>
    </div>
  );
}
