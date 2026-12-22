import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { connectTestDatabase, disconnectTestDatabase, clearTestDatabase } from '../../exercises/__tests__/testDb';
import { startApiTestClient, createTestUser } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';
import { addDays, localDateString, weekStartOf } from '../../plans/planWeek';
import { weekdayOf } from '../activitySchedule';
import { OnboardingResponse } from '../../onboarding/onboardingResponse.model';
import { Activity } from '../activity.model';
import mongoose from 'mongoose';
import { WorkoutLog } from '../../workoutLogs/workoutLog.model';

// Dec 22: her own activities over the API — only she changes them, her live coach reads her week.

let api: ApiTestClient;
type User = Awaited<ReturnType<typeof createTestUser>>;
let coach: User;
let otherCoach: User;
let trainee: User;
let other: User;

const today = () => localDateString(new Date(), 'Asia/Jerusalem');
const thisWeek = () => weekStartOf(today());

async function create(body: Record<string, unknown>, user = trainee) {
  return api.request('POST', '/activities', { token: user.token, body });
}

async function week(user = trainee, weekStart?: string) {
  const query = weekStart ? `?weekStart=${weekStart}` : '';
  return (await api.request('GET', `/activities${query}`, { token: user.token })).body;
}

/** A weekly series on every day, started a week ago — every day of this week has one. */
async function everyDay(fields: Record<string, unknown> = {}) {
  const created = await create({
    type: 'pilates',
    time: '18:00',
    durationMin: 50,
    schedule: { kind: 'weekly', weekdays: [0, 1, 2, 3, 4, 5, 6], startDate: addDays(thisWeek(), -7), endDate: null },
    ...fields,
  });
  expect(created.status).toBe(201);
  return created.body.activity.id as string;
}

describe('her own activities (API)', () => {
  beforeAll(async () => {
    await connectTestDatabase();
    api = await startApiTestClient();
  });

  afterAll(async () => {
    await api.close();
    await disconnectTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    coach = await createTestUser('coach@example.com', { role: 'coach' });
    otherCoach = await createTestUser('other-coach@example.com', { role: 'coach' });
    trainee = await createTestUser('maya@example.com', { coachId: coach.user._id });
    other = await createTestUser('dana@example.com');
  });

  it('a weekly series appears on its days every week; questionnaire activities come first in the sheet', async () => {
    await OnboardingResponse.create({ userId: trainee.user._id, answers: { preferredActivities: ['yoga', 'other_activity', 'swimming'] } });
    const day = weekdayOf(today());
    await create({ type: 'yoga', schedule: { kind: 'weekly', weekdays: [day], startDate: today(), endDate: null } });

    const now = await week();
    expect(now.weekStartDate).toBe(thisWeek());
    expect(now.occurrences.map((o: { date: string }) => o.date)).toEqual([today()]);
    expect(now.questionnaireTypes).toEqual(['yoga', 'swimming']);
    const next = await week(trainee, addDays(thisWeek(), 7));
    expect(next.occurrences.map((o: { date: string }) => o.date)).toEqual([addDays(today(), 7)]);
  });

  it('a one-off on a date; "other" needs her words; bad input is refused', async () => {
    expect((await create({ type: 'swimming', schedule: { kind: 'once', date: today() } })).status).toBe(201);
    expect((await create({ type: 'other', schedule: { kind: 'once', date: today() } })).status).toBe(400);
    expect((await create({ type: 'other', customType: 'Aerial silk', schedule: { kind: 'once', date: today() } })).status).toBe(201);
    for (const bad of [
      { type: 'chess', schedule: { kind: 'once', date: today() } },
      { type: 'yoga', time: '25:00', schedule: { kind: 'once', date: today() } },
      { type: 'yoga', durationMin: 2, schedule: { kind: 'once', date: today() } },
      { type: 'yoga', schedule: { kind: 'weekly', weekdays: [], startDate: today() } },
      { type: 'yoga', schedule: { kind: 'weekly', weekdays: [1], startDate: today(), endDate: addDays(today(), -1) } },
    ]) {
      expect((await create(bad)).status).toBe(400);
    }
    expect((await week()).occurrences).toHaveLength(2);
  });

  it('a new run is refused; an old saved run still edits, keeps its type and can\'t be switched back to later', async () => {
    const refused = await create({ type: 'running', schedule: { kind: 'once', date: today() } });
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe('activity_type_retired');

    const old = await Activity.create({ traineeId: trainee.user._id, type: 'running', schedule: { kind: 'once', date: today() } });
    const id = String(old._id);
    const edited = await api.request('PATCH', `/activities/${id}`, { token: trainee.token, body: { type: 'running', time: '06:30' } });
    expect(edited.status).toBe(200);
    expect(edited.body.activity).toMatchObject({ type: 'running', time: '06:30' });
    expect((await week()).occurrences[0]).toMatchObject({ type: 'running' });

    const yoga = await create({ type: 'yoga', schedule: { kind: 'once', date: today() } });
    const toRun = await api.request('PATCH', `/activities/${yoga.body.activity.id}`, { token: trainee.token, body: { type: 'running' } });
    expect(toRun.status).toBe(400);
  });

  it('edit "only this time" changes one day; "from now on" changes the rest and keeps the past', async () => {
    const id = await everyDay();
    const first = thisWeek();
    const once = await api.request('PATCH', `/activities/${id}/occurrences/${addDays(first, 1)}`, {
      token: trainee.token,
      body: { scope: 'once', changes: { time: '07:00' } },
    });
    expect(once.status).toBe(200);
    let days = (await week()).occurrences;
    expect(days.find((o: { date: string }) => o.date === addDays(first, 1))).toMatchObject({ time: '07:00', edited: true });
    expect(days.find((o: { date: string }) => o.date === addDays(first, 2))).toMatchObject({ time: '18:00', edited: false });

    const following = await api.request('PATCH', `/activities/${id}/occurrences/${addDays(first, 3)}`, {
      token: trainee.token,
      body: { scope: 'following', changes: { place: 'Studio B' } },
    });
    expect(following.status).toBe(200);
    days = (await week()).occurrences;
    expect(days).toHaveLength(7);
    expect(days.filter((o: { place: string | null }) => o.place === 'Studio B').map((o: { date: string }) => o.date)).toEqual(
      [3, 4, 5, 6].map((offset) => addDays(first, offset)),
    );
    // The past week still has the old fields (no place).
    expect((await week(trainee, addDays(first, -7))).occurrences.every((o: { place: string | null }) => o.place === null)).toBe(true);
    // Two series in her list now.
    expect((await api.request('GET', '/activities/series', { token: trainee.token })).body.activities).toHaveLength(2);
  });

  it('delete one day, delete the whole series', async () => {
    const id = await everyDay();
    const day = addDays(thisWeek(), 2);
    expect((await api.request('DELETE', `/activities/${id}/occurrences/${day}`, { token: trainee.token })).status).toBe(204);
    expect((await week()).occurrences.map((o: { date: string }) => o.date)).not.toContain(day);
    expect((await week()).occurrences).toHaveLength(6);
    expect((await api.request('DELETE', `/activities/${id}`, { token: trainee.token })).status).toBe(204);
    expect((await week()).occurrences).toHaveLength(0);
  });

  it('stop the series keeps the past and drops the future; pause / resume', async () => {
    const id = await everyDay();
    const stopped = await api.request('POST', `/activities/${id}/stop`, { token: trainee.token });
    expect(stopped.status).toBe(200);
    expect(stopped.body.activity.status).toBe('ended');
    const dates = (await week()).occurrences.map((o: { date: string }) => o.date);
    expect(dates.every((date: string) => date < today())).toBe(true);
    expect((await week(trainee, addDays(thisWeek(), -7))).occurrences).toHaveLength(7);

    const second = await everyDay({ type: 'yoga' });
    expect((await api.request('POST', `/activities/${second}/pause`, { token: trainee.token })).body.activity.status).toBe('paused');
    expect((await week(trainee, addDays(thisWeek(), 7))).occurrences.filter((o: { type: string }) => o.type === 'yoga')).toHaveLength(0);
    expect((await api.request('POST', `/activities/${second}/resume`, { token: trainee.token })).body.activity.status).toBe('active');
    expect((await week(trainee, addDays(thisWeek(), 7))).occurrences.filter((o: { type: string }) => o.type === 'yoga')).toHaveLength(7);
  });

  it('done marks: today counts as an active day; a future day is refused', async () => {
    const id = await everyDay();
    expect((await api.request('PUT', `/activities/${id}/done/${today()}`, { token: trainee.token, body: { done: true } })).status).toBe(204);
    const now = await week();
    expect(now.occurrences.find((o: { date: string }) => o.date === today())).toMatchObject({ done: true });
    expect(now.activeDays).toBe(1);
    expect((await api.request('PUT', `/activities/${id}/done/${addDays(today(), 1)}`, { token: trainee.token, body: { done: true } })).status).toBe(400);
    expect((await api.request('PUT', `/activities/${id}/done/${today()}`, { token: trainee.token, body: { done: false } })).status).toBe(204);
    expect((await week()).activeDays).toBe(0);
  });

  it('her done days (History): only marked days, newest first, only hers', async () => {
    const id = await everyDay();
    for (const date of [addDays(today(), -2), today()]) {
      expect((await api.request('PUT', `/activities/${id}/done/${date}`, { token: trainee.token, body: { done: true } })).status).toBe(204);
    }
    const mine = await api.request('GET', '/activities/done', { token: trainee.token });
    expect(mine.status).toBe(200);
    expect(mine.body.occurrences.map((o: { date: string }) => o.date)).toEqual([today(), addDays(today(), -2)]);
    expect(mine.body.occurrences[0]).toMatchObject({ type: 'pilates', done: true, durationMin: 50 });
    expect((await api.request('GET', '/activities/done', { token: other.token })).body.occurrences).toEqual([]);
  });

  it('the week lists the days she finished a workout (for the week strip)', async () => {
    expect((await week()).workoutDays).toEqual([]);
    await WorkoutLog.create({
      traineeId: trainee.user._id,
      planId: new mongoose.Types.ObjectId(),
      coachingId: new mongoose.Types.ObjectId(),
      workoutId: new mongoose.Types.ObjectId(),
      workoutTitle: 'Free',
      status: 'completed',
      startedAt: new Date(Date.now() - 60_000),
      finishedAt: new Date(),
      stats: { durationSec: 60, totalVolume: 0, setsCompleted: 1, prCount: 0 },
      sets: [],
    });
    const now = await week();
    expect(now.workoutDays).toEqual([today()]);
    expect(now.activeDays).toBe(1);
  });

  it('a week without a plan with a done activity counts for her streak', async () => {
    const id = await everyDay();
    await api.request('PUT', `/activities/${id}/done/${today()}`, { token: trainee.token, body: { done: true } });
    const overview = await api.request('GET', '/achievements', { token: trainee.token });
    expect(overview.body.streak.current).toBe(1);
  });

  it('only she changes them: another trainee gets 404, a coach can\'t write; her live coach reads, another coach can\'t', async () => {
    const id = await everyDay();
    expect((await api.request('PATCH', `/activities/${id}`, { token: other.token, body: { title: 'x' } })).status).toBe(404);
    expect((await api.request('DELETE', `/activities/${id}`, { token: other.token })).status).toBe(404);
    expect((await api.request('PUT', `/activities/${id}/done/${today()}`, { token: other.token, body: { done: true } })).status).toBe(404);
    expect((await week(other)).occurrences).toHaveLength(0);
    expect((await api.request('POST', '/activities', { token: coach.token, body: { type: 'yoga', schedule: { kind: 'once', date: today() } } })).status).toBe(403);

    const asCoach = await api.request('GET', `/coach/trainees/${trainee.id}/activities`, { token: coach.token });
    expect(asCoach.status).toBe(200);
    expect(asCoach.body.occurrences).toHaveLength(7);
    expect(asCoach.body).not.toHaveProperty('questionnaireTypes');
    expect((await api.request('GET', `/coach/trainees/${trainee.id}/activities`, { token: otherCoach.token })).status).toBe(404);
  });
});
