import { useCopy } from '@sistem/shared';
import { Switch } from '../../../../components/common/Switch/Switch';
import { nutritionCopy } from '../../copy';
import './PortionKcalToggle.css';

interface PortionKcalToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** "Show the trainee calories per portion" (owner, 2026-12-22): off by default; reaches her with the next publish. */
export function PortionKcalToggle({ checked, onChange }: PortionKcalToggleProps) {
  const copy = useCopy(nutritionCopy);
  return (
    <div className="nb-portion-kcal">
      <Switch label={copy.builder.showPortionKcal} checked={checked} onChange={onChange} />
      <p className="nb-portion-kcal-hint">{copy.builder.showPortionKcalHint}</p>
    </div>
  );
}
