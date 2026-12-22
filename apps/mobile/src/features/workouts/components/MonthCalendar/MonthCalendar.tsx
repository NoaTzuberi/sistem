import { Fragment } from 'react';
import { IconChevronLeft, IconChevronRight, IconFlame, IconStarFilled } from '@tabler/icons-react';
import { fill, formatDateOnly, formatPlural, useCopy, useI18n, useLanguage, weekdayName } from '@sistem/shared';
import { dayNumber, formatMonthTitle, type CalendarDay, type MonthKey } from '../../data/historyDisplay';
import { workoutCopy } from '../../copy';
import { DisplayText } from '../../../../components/common/DisplayText/DisplayText';
import './MonthCalendar.css';

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const MAX_DOTS = 3;

interface MonthCalendarProps {
  month: MonthKey;
  days: CalendarDay[];
  /** The next-month button is off on the current month. */
  canGoNext: boolean;
  canGoPrevious: boolean;
  onPrevious: () => void;
  onNext: () => void;
  selectedDay: string | null;
  /** Tap a day (of this month, up to today) to open it under the calendar; tap it again to close. */
  onSelectDay: (date: string) => void;
  /** "3 workouts · 2 active days · 45 min" for the shown month. */
  summary: { count: number; activeDays: number; minutes: number } | null;
  /** Consecutive counting weeks (the server's streak); null / 0 = no chip. */
  streak: number | null;
}

/** Numbers read left to right in the numeric face inside a Hebrew line. */
function withNumbers(text: string) {
  return text.split(/(\d+)/).map((part, index) =>
    /\d/.test(part) ? (
      <bdi key={index} dir="ltr" className="month-calendar-num-text">
        {part}
      </bdi>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/**
 * One month, Sunday first, showing her progress: a finished plan workout = a filled pink day, a free workout = an ink
 * dot, her own workouts = dots in their type colors (up to 3), a record = a star badge, today ringed, empty days light.
 */
export function MonthCalendar({ month, days, canGoNext, canGoPrevious, onPrevious, onNext, selectedDay, onSelectDay, summary, streak }: MonthCalendarProps) {
  const copy = useCopy(workoutCopy);
  const language = useLanguage();
  const { plural } = useI18n();
  const hasPlan = days.some((day) => day.inMonth && day.logs.some((item) => !item.isFree));
  const hasFree = days.some((day) => day.inMonth && day.logs.some((item) => item.isFree));
  const hasPr = days.some((day) => day.inMonth && day.hasPr);
  const summaryLine = summary
    ? fill(copy.history.monthLine, {
        count: formatPlural(language, copy.history.workoutCount, summary.count),
        days: formatPlural(language, copy.history.activeDayCount, summary.activeDays),
        minutes: fill(copy.history.minutesCount, { count: summary.minutes }),
      })
    : null;

  return (
    <div className="month-calendar">
      <div className="month-calendar-head">
        <div className="month-calendar-heading">
          <h3 className="month-calendar-title display-title" aria-live="polite">
            <DisplayText text={formatMonthTitle(month, language)} />
          </h3>
          {streak !== null && streak > 0 && (
            <span className="month-calendar-streak">
              <IconFlame size={13} stroke={2.2} aria-hidden="true" />
              {withNumbers(plural(copy.history.streak, streak))}
            </span>
          )}
        </div>
        <div className="month-calendar-nav">
          <button type="button" className="month-calendar-arrow" onClick={onPrevious} disabled={!canGoPrevious} aria-label={copy.history.previousMonth}>
            <IconChevronLeft className="flip-rtl" size={16} stroke={2.2} aria-hidden="true" />
          </button>
          <button type="button" className="month-calendar-arrow" onClick={onNext} disabled={!canGoNext} aria-label={copy.history.nextMonth}>
            <IconChevronRight className="flip-rtl" size={16} stroke={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
      {summaryLine && <p className="month-calendar-summary">{withNumbers(summaryLine)}</p>}

      <div className="month-calendar-grid" role="grid" aria-label={formatMonthTitle(month, language)}>
        <div className="month-calendar-row" role="row">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="month-calendar-weekday" role="columnheader" aria-label={weekdayName(weekday, language)}>
              {weekdayName(weekday, language, 'narrow')}
            </span>
          ))}
        </div>
        {Array.from({ length: days.length / 7 }, (_, row) => (
          <div key={row} className="month-calendar-row" role="row">
            {days.slice(row * 7, row * 7 + 7).map((day) => {
              const plan = day.logs.some((item) => !item.isFree);
              const dots = [
                ...day.logs.filter((item) => item.isFree).map((item) => ({ key: item.log.id, color: null })),
                ...day.activities.map((item) => ({ key: `${item.occurrence.activityId}:${item.date}`, color: item.color })),
              ].slice(0, MAX_DOTS);
              const count = day.logs.length + day.activities.length;
              const tappable = day.inMonth && !day.isFuture;
              const content = (
                <>
                  <span className="month-calendar-number">{dayNumber(day.date)}</span>
                  <span className="month-calendar-dots" aria-hidden="true">
                    {dots.map((dot) => (
                      <span key={dot.key} className="month-calendar-dot" data-activity-color={dot.color ?? undefined} data-free={dot.color ? undefined : ''} />
                    ))}
                  </span>
                  {day.hasPr && (
                    <span className="month-calendar-pr" aria-hidden="true">
                      <IconStarFilled size={8} />
                    </span>
                  )}
                </>
              );
              const props = {
                className: 'month-calendar-day',
                'data-out': day.inMonth ? undefined : '',
                'data-plan': plan ? '' : undefined,
                'data-empty': count === 0 ? '' : undefined,
                'data-today': day.isToday ? '' : undefined,
              };
              const dateLabel = formatDateOnly(day.date, language);
              return (
                <span key={day.date} role="gridcell" className="month-calendar-cell">
                  {tappable ? (
                    <button
                      type="button"
                      {...props}
                      aria-pressed={selectedDay === day.date}
                      aria-label={
                        (count > 0 ? formatPlural(language, copy.history.dayWorkouts, count, { date: dateLabel }) : `${dateLabel}, ${copy.history.restDay}`) +
                        (day.hasPr ? `, ${copy.history.tagPr}` : '')
                      }
                      onClick={() => onSelectDay(day.date)}
                    >
                      {content}
                    </button>
                  ) : (
                    <span {...props}>{content}</span>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {(hasPlan || hasFree || hasPr) && (
        <ul className="month-calendar-legend">
          {hasPlan && (
            <li className="month-calendar-legend-item">
              <span className="month-calendar-swatch" aria-hidden="true" />
              {copy.history.filterPlan}
            </li>
          )}
          {hasFree && (
            <li className="month-calendar-legend-item">
              <span className="month-calendar-dot" data-free="" aria-hidden="true" />
              {copy.history.legendFree}
            </li>
          )}
          {hasPr && (
            <li className="month-calendar-legend-item">
              <span className="month-calendar-pr month-calendar-pr-legend" aria-hidden="true">
                <IconStarFilled size={8} />
              </span>
              {copy.history.tagPr}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
