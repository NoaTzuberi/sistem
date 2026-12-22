import { describe, expect, it } from 'vitest';
import { countActiveDays, expandOccurrences, seriesStatus, splitSeries, stoppedEndDate, weekdayOf } from '../activitySchedule';
import type { ActivityFacts } from '../activitySchedule';
import { withActivityWeeks } from '../../achievements/streak';

// Dec 22: the pure rules of her activities' days. 2026-12-20 is a Sunday.

const SUNDAY = '2026-12-20';

function series(fields: Partial<ActivityFacts> = {}): ActivityFacts & { schedule: Extract<ActivityFacts['schedule'], { kind: 'weekly' }> } {
  return {
    id: 'a1',
    type: 'pilates',
    title: null,
    time: '18:00',
    durationMin: 50,
    schedule: { kind: 'weekly', weekdays: [1, 3], startDate: '2026-12-01', endDate: null },
    pauses: [],
    exceptions: [],
    done: [],
    ...fields,
  } as ActivityFacts & { schedule: Extract<ActivityFacts['schedule'], { kind: 'weekly' }> };
}

describe('activity schedule', () => {
  it('knows the weekday from the date alone (0 = Sunday)', () => {
    expect(weekdayOf(SUNDAY)).toBe(0);
    expect(weekdayOf('2026-12-26')).toBe(6);
  });

  it('expands a weekly series into every chosen day of each week, on its own every week', () => {
    const week = expandOccurrences([series()], SUNDAY, '2026-12-26');
    expect(week.map((day) => day.date)).toEqual(['2026-12-21', '2026-12-23']);
    expect(week[0]).toMatchObject({ activityId: 'a1', recurring: true, type: 'pilates', time: '18:00', done: false, edited: false });
    const nextWeek = expandOccurrences([series()], '2026-12-27', '2027-01-02');
    expect(nextWeek.map((day) => day.date)).toEqual(['2026-12-28', '2026-12-30']);
  });

  it('respects the start, the end date and pauses', () => {
    expect(expandOccurrences([series({ schedule: { kind: 'weekly', weekdays: [1, 3], startDate: '2026-12-22', endDate: null } })], SUNDAY, '2026-12-26').map((d) => d.date)).toEqual(['2026-12-23']);
    expect(expandOccurrences([series({ schedule: { kind: 'weekly', weekdays: [1, 3], startDate: '2026-12-01', endDate: '2026-12-21' } })], SUNDAY, '2026-12-26').map((d) => d.date)).toEqual(['2026-12-21']);
    expect(expandOccurrences([series({ pauses: [{ from: '2026-12-22', to: null }] })], SUNDAY, '2026-12-26').map((d) => d.date)).toEqual(['2026-12-21']);
  });

  it('applies one day\'s changes ("only this time") and removals', () => {
    const changed = series({
      exceptions: [
        { date: '2026-12-21', kind: 'edit', changes: { time: '07:00', place: 'Studio B' } },
        { date: '2026-12-23', kind: 'skip' },
      ],
    });
    const week = expandOccurrences([changed], SUNDAY, '2026-12-26');
    expect(week).toHaveLength(1);
    expect(week[0]).toMatchObject({ date: '2026-12-21', time: '07:00', place: 'Studio B', durationMin: 50, edited: true });
  });

  it('a one-off appears on its day only; sorted by date then time', () => {
    const once: ActivityFacts = { ...series(), id: 'o1', type: 'swimming', time: '06:30', schedule: { kind: 'once', date: '2026-12-21' } };
    expect(expandOccurrences([series(), once], SUNDAY, '2026-12-26').map((d) => `${d.date} ${d.activityId}`)).toEqual([
      '2026-12-21 o1',
      '2026-12-21 a1',
      '2026-12-23 a1',
    ]);
  });

  it('"from now on" ends the old series the day before and moves later marks to the new one', () => {
    const split = splitSeries(
      series({ done: [{ date: '2026-12-14', at: new Date() }, { date: '2026-12-21', at: new Date() }], exceptions: [{ date: '2026-12-28', kind: 'skip' }] }),
      '2026-12-21',
    );
    expect(split.oldEndDate).toBe('2026-12-20');
    expect(split.next.schedule).toEqual({ kind: 'weekly', weekdays: [1, 3], startDate: '2026-12-21', endDate: null });
    expect(split.keep.done.map((mark) => mark.date)).toEqual(['2026-12-14']);
    expect(split.next.done.map((mark) => mark.date)).toEqual(['2026-12-21']);
    expect(split.next.exceptions).toEqual([{ date: '2026-12-28', kind: 'skip' }]);
  });

  it('"stop the series" keeps the past (and today when done)', () => {
    expect(stoppedEndDate(series(), '2026-12-23')).toBe('2026-12-22');
    expect(stoppedEndDate(series({ done: [{ date: '2026-12-23', at: new Date() }] }), '2026-12-23')).toBe('2026-12-23');
  });

  it('series status: active / paused / ended', () => {
    expect(seriesStatus(series(), '2026-12-22')).toBe('active');
    expect(seriesStatus(series({ pauses: [{ from: '2026-12-20', to: null }] }), '2026-12-22')).toBe('paused');
    expect(seriesStatus(series({ schedule: { kind: 'weekly', weekdays: [1], startDate: '2026-12-01', endDate: '2026-12-21' } }), '2026-12-22')).toBe('ended');
  });

  it('active days: workouts and done activities, each day once', () => {
    expect(countActiveDays(SUNDAY, '2026-12-26', ['2026-12-21', '2026-12-22', '2026-12-30'], ['2026-12-22', '2026-12-24'])).toBe(3);
  });
});

describe('streak with her activities', () => {
  const at = (date: string) => new Date(`${date}T10:00:00Z`);

  it('a week WITHOUT a plan counts when she did an activity; a plan week is left as it is', () => {
    const planWeeks = [{ weekStartDate: '2026-12-06', planned: 3, done: [] }];
    const weeks = withActivityWeeks(planWeeks, [
      { date: '2026-12-08', at: at('2026-12-08') }, // plan week: no change
      { date: '2026-12-15', at: at('2026-12-15') },
      { date: '2026-12-14', at: at('2026-12-14') },
    ]);
    expect(weeks).toEqual([
      { weekStartDate: '2026-12-06', planned: 3, done: [] },
      { weekStartDate: '2026-12-13', planned: 1, done: [{ at: at('2026-12-14'), logId: null }] },
    ]);
  });
});
