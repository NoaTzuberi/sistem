import { Fragment, useState } from 'react';
import type { WorkoutLog, WorkoutLogSet } from '@sistem/types';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import { fill, formatDuration, groupLogSetsByExercise, logExerciseNames, sharedCopy, useCopy, useLanguage } from '@sistem/shared';
import type { Language } from '@sistem/types';
import { recordSetIndexes } from '../../data/logSetRecords';
import { workoutCopy } from '../../copy';
import './WorkoutLogSets.css';

/** "12 × 10.5 ק״ג" / "12 חזרות" / "45 שנ׳", numbers read left to right in the numeric face. */
function SetAmount({ set, language }: { set: WorkoutLogSet; language: Language }) {
  const shared = sharedCopy[language];
  const text =
    set.durationSec !== undefined
      ? formatDuration(set.durationSec, language) + (set.weight !== undefined ? ` × ${set.weight} ${shared.units.kg}` : '')
      : set.weight !== undefined
        ? `${set.reps ?? '—'} × ${set.weight} ${shared.units.kg}`
        : fill(shared.log.reps, { reps: set.reps ?? '—' });
  return (
    <span className="wk-log-set-value">
      {text.split(/(\d[\d.,]*(?: × \d[\d.,]*)?)/).map((part, index) =>
        /\d/.test(part) ? (
          <bdi key={index} dir="ltr" className="wk-log-set-num">
            {part}
          </bdi>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

/**
 * What she did, one white card per exercise in the player's style: done sets with the number circle and a cherry
 * check (a record set gets an orange "שיא"), missed sets muted with "דילגת" and "2 מתוך 3 סטים" in the header; an
 * exercise with no set done folds to one row ("לא בוצע") that opens its planned sets.
 */
export function WorkoutLogSets({ log }: { log: WorkoutLog }) {
  const language = useLanguage();
  const shared = useCopy(sharedCopy);
  const copy = useCopy(workoutCopy);
  const names = logExerciseNames(log);
  const records = recordSetIndexes(log.sets, log.personalRecords ?? []);
  const [open, setOpen] = useState<Set<number>>(new Set());

  function toggle(index: number) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <div className="wk-log-list">
      {groupLogSetsByExercise(log.sets).map((group, index) => {
        const recordAt = records.get(group.exerciseId);
        const name = names.get(group.exerciseId) ?? shared.log.exercise;
        const done = group.sets.filter((set) => set.completed).length;
        const total = group.sets.length;
        const skipped = done === 0;
        const expanded = open.has(index);
        const listId = `wk-log-sets-${index}`;

        const sets = (
          <ol className="wk-log-sets" id={listId}>
            {group.sets.map((set) => (
              <li key={set.setIndex} className={set.completed ? 'wk-log-set' : 'wk-log-set wk-log-set-missed'}>
                <span className="wk-log-set-number">{set.setIndex + 1}</span>
                <SetAmount set={set} language={language} />
                {recordAt === set.setIndex && <span className="wk-log-pr">{copy.log.prChip}</span>}
                {set.completed ? (
                  <span className="wk-log-set-done">
                    <IconCheck size={16} stroke={3} aria-hidden="true" />
                  </span>
                ) : (
                  !skipped && <span className="wk-log-set-skip">{copy.log.skipped}</span>
                )}
              </li>
            ))}
          </ol>
        );

        if (skipped) {
          return (
            <section key={index} className="wk-log-card wk-log-card-skipped">
              <button type="button" className="wk-log-collapsed" aria-expanded={expanded} aria-controls={listId} onClick={() => toggle(index)}>
                <bdi className="wk-log-name-text">{name}</bdi>
                <span className="wk-log-not-done">{copy.log.notDone}</span>
                <IconChevronDown className="wk-log-chevron" size={16} stroke={2.2} aria-hidden="true" />
              </button>
              {expanded && sets}
            </section>
          );
        }

        return (
          <section key={index} className="wk-log-card">
            <h2 className="wk-log-name">
              <bdi className="wk-log-name-text">{name}</bdi>
              {recordAt === null && <span className="wk-log-pr">{copy.log.prChip}</span>}
              {done < total && <span className="wk-log-count">{fill(copy.log.setsDone, { done, total })}</span>}
            </h2>
            {sets}
          </section>
        );
      })}
    </div>
  );
}
