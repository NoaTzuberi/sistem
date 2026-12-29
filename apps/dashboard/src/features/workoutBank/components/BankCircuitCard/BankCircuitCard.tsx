import { describePrescription, fill, rangeText, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import type { BankCircuit, PlanExercise } from '@sistem/types';
import { BodyIcon } from '../../../../components/common/BodyIcon/BodyIcon';
import { workoutBankCopy } from '../../copy';
import './BankCircuitCard.css';

interface BankCircuitCardProps {
  circuit: BankCircuit;
  stations: PlanExercise[];
}

/** EMOM / AMRAP as one purple card: its rounds + work / rest, then the numbered stations. */
export function BankCircuitCard({ circuit, stations }: BankCircuitCardProps) {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const isAmrap = circuit.kind === 'amrap';
  const mark = sharedCopy[language].bank.secondsMark;
  const title = isAmrap
    ? fill(copy.circuitAmrap, { blocks: circuit.blocks ?? stations[0]?.sets ?? 0, minutes: (circuit.blockSec ?? 0) / 60 })
    : fill(copy.circuitInterval, { label: circuit.label ?? '', rounds: circuit.rounds ?? stations[0]?.sets ?? 0 }).replace(/^ · /, '');
  const line = isAmrap
    ? fill(copy.circuitAmrapRule, { rest: rangeText(circuit.restBetweenBlocksSec ?? 0, undefined, mark) })
    : fill(copy.circuitWorkRest, { work: rangeText(circuit.workSec ?? 0, undefined, mark), rest: rangeText(circuit.restSec ?? 0, undefined, mark) });

  return (
    <section className="bank-circuit">
      <header className="bank-circuit-head">
        <span className="bank-circuit-icon">
          <BodyIcon name="aerobic" />
        </span>
        <div>
          <b className="bank-circuit-title">
            <bdi>{title}</bdi>
          </b>
          <small className="bank-circuit-line">{line}</small>
        </div>
      </header>
      <ol className="bank-circuit-stations">
        {stations.map((station, index) => {
          const target = describePrescription(station, language).slice(1, 2)[0];
          return (
            <li key={station.id} className="bank-circuit-station">
              <span className="bank-circuit-number">{index + 1}</span>
              <span className="bank-circuit-main">
                <span className="bank-circuit-name" dir="auto">
                  {station.label ?? station.exercise?.name}
                </span>
                {station.alternatives?.map((alternative) => (
                  <span key={alternative.exerciseId} className="bank-circuit-sub" dir="auto">
                    {fill(copy.alternative, { name: alternative.label ?? alternative.exercise?.name ?? '' })}
                  </span>
                ))}
                {station.notes && (
                  <span className="bank-circuit-sub" dir="auto">
                    {station.notes}
                  </span>
                )}
              </span>
              {/* AMRAP stations count reps; an interval station's time is the header's. */}
              {isAmrap && target && (
                <span className="bank-circuit-target">
                  <b>{target.value}</b> {target.after}
                  {target.note && <span dir="auto"> {target.note}</span>}
                </span>
              )}
              {!isAmrap && station.targetNote && (
                <span className="bank-circuit-target" dir="auto">
                  {station.targetNote}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
