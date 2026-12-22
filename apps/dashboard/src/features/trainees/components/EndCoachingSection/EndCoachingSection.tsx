import './EndCoachingSection.css';

interface EndCoachingSectionProps {
  label: string;
  onEnd: () => void;
}

/** The drawer's last section, apart from the links above it: one soft cherry "סיום ליווי" button (it asks first). */
export function EndCoachingSection({ label, onEnd }: EndCoachingSectionProps) {
  return (
    <section className="tqv-end">
      <button className="tqv-end-button" type="button" aria-haspopup="dialog" onClick={onEnd}>
        {label}
      </button>
    </section>
  );
}
