import type { CSSProperties } from 'react';
import { fill, formatPlural, formatWeekSpan, useCopy, useLanguage } from '@sistem/shared';
import { formatTotalTime, weekBarRatio, type LogWeekGroup } from '../../data/historyDisplay';
import { DisplayText } from '../../../../components/common/DisplayText/DisplayText';
import { WorkoutLogRow } from '../WorkoutLogRow/WorkoutLogRow';
import { ActivityLogRow } from '../ActivityLogRow/ActivityLogRow';
import { workoutCopy } from '../../copy';
import './WorkoutLogGroup.css';

interface WorkoutLogGroupProps {
  group: LogWeekGroup;
  /** Her current week's Sunday: that group reads "This week". */
  currentWeekStart: string;
  timeZone: string;
}

/**
 * One plan week of the log: "This week" / "Oct 4 – 10", how many workouts and the total time, a thin bar of its
 * minutes against the week before, then its items as white cards (plan / free logs and her own workouts).
 */
export function WorkoutLogGroup({ group, currentWeekStart, timeZone }: WorkoutLogGroupProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const title = group.weekStartDate === currentWeekStart ? copy.history.thisWeek : formatWeekSpan(group.weekStartDate, language);
  const titleId = `log-week-${group.weekStartDate}`;
  return (
    <section className="workout-log-group" aria-labelledby={titleId}>
      <h3 className="workout-log-group-head">
        <span className="workout-log-group-title display-title" id={titleId}>
          <DisplayText text={title} />
        </span>
        <span className="workout-log-group-summary">
          {fill(copy.history.groupSummary, {
            count: formatPlural(language, copy.history.workoutCount, group.items.length),
            time: formatTotalTime(group.totalSec, language),
          })}
        </span>
      </h3>
      <span className="workout-log-group-bar" role="img" aria-label={copy.history.weekBar}>
        <span className="workout-log-group-bar-fill" style={{ '--week-bar-ratio': weekBarRatio(group) } as CSSProperties} />
      </span>
      <ul className="workout-log-group-list">
        {group.items.map((item) => (
          <li key={item.kind === 'log' ? item.log.id : `${item.occurrence.activityId}:${item.date}`}>
            {item.kind === 'log' ? <WorkoutLogRow item={item} timeZone={timeZone} /> : <ActivityLogRow item={item} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
