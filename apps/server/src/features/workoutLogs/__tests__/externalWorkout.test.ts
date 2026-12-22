import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { connectTestDatabase, disconnectTestDatabase, clearTestDatabase } from '../../exercises/__tests__/testDb';
import { startApiTestClient, createTestUser } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';
import { Plan } from '../../plans/plan.model';
import { addDays, currentWeekStart } from '../../plans/planWeek';
import { WorkoutLog } from '../workoutLog.model';

// Dec 22: an external workout (a title only, e.g. "פילאטיס בסטודיו") — the coach saves / publishes it
// without exercises, the trainee marks it done (and can undo it this week), it never starts a session.

type TestUser = Awaited<ReturnType<typeof createTestUser>>;

const TIMEZONE = 'Asia/Jerusalem';
const THIS_WEEK = currentWeekStart(TIMEZONE);
const EXERCISE_ID = '64b000000000000000000001';

let api: ApiTestClient;
let coach: TestUser;
let trainee: TestUser;

async function createPlan(weekStartDate = THIS_WEEK) {
  return Plan.create({
    traineeId: trainee.user._id,
    coachId: coach.user._id,
    weekStartDate,
    status: 'published',
    publishedAt: new Date(),
    workouts: [
      { title: 'Lower Body', order: 0, exercises: [{ exerciseId: EXERCISE_ID, sets: 3, reps: 10 }] },
      { title: 'פילאטיס בסטודיו', order: 1, kind: 'external', dayOfWeek: 2, notes: 'Bring socks', exercises: [] },
    ],
  });
}

type CreatedPlan = Awaited<ReturnType<typeof createPlan>>;
const markDone = (plan: CreatedPlan, index = 1, user = trainee) =>
  api.request('POST', '/workout-logs/external', { token: user.token, body: { planId: String(plan._id), workoutId: String(plan.workouts[index]._id) } });

describe('external workouts', () => {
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
    coach = await createTestUser('coach@example.com', { role: 'coach', timezone: TIMEZONE });
    trainee = await createTestUser('t@example.com', {
      coachId: coach.user._id,
      coachingStatus: 'active',
      timezone: TIMEZONE,
      onboardingStatus: 'completed',
      onboardingCompletedAt: new Date(),
    });
  });

  it('the coach saves and publishes a title-only workout (exercises sent are ignored)', async () => {
    const created = await api.request('POST', `/coach/trainees/${trainee.id}/plans`, { token: coach.token, body: { weekStartDate: THIS_WEEK } });
    expect(created.status).toBe(201);
    const planId = created.body.plan?.id ?? created.body.id;
    const saved = await api.request('PUT', `/coach/trainees/${trainee.id}/plans/${planId}`, {
      token: coach.token,
      body: { workouts: [{ title: 'פילאטיס בסטודיו', kind: 'external', dayOfWeek: 3, notes: 'Studio 2', exercises: [{ exerciseId: EXERCISE_ID, sets: 3, reps: 10 }] }] },
    });
    expect(saved.status).toBe(200);
    const workout = (saved.body.plan ?? saved.body).workouts[0];
    expect(workout).toMatchObject({ title: 'פילאטיס בסטודיו', kind: 'external', dayOfWeek: 3, notes: 'Studio 2', exercises: [] });

    const published = await api.request('POST', `/coach/trainees/${trainee.id}/plans/${planId}/publish`, { token: coach.token, body: {} });
    expect(published.status).toBe(200);
  });

  it('she marks it done once; the week shows it done; it never starts a session', async () => {
    const plan = await createPlan();
    const done = await markDone(plan);
    expect(done.status).toBe(201);
    expect(done.body.log).toMatchObject({ status: 'completed', workoutTitle: 'פילאטיס בסטודיו' });
    expect((await markDone(plan)).status).toBe(409);

    const week = await api.request('GET', '/plans/week', { token: trainee.token });
    const external = week.body.plan.workouts.find((workout: { kind?: string }) => workout.kind === 'external');
    expect(external.status).toBe('done');
    // "Start next workout" never points at it.
    expect(week.body.nextWorkoutId).toBe(String(plan.workouts[0]._id));

    const start = await api.request('POST', '/workout-logs', { token: trainee.token, body: { planId: String(plan._id), workoutId: String(plan.workouts[1]._id) } });
    expect(start.status).toBe(404);
  });

  it('refuses a strength workout, another week and another trainee', async () => {
    const plan = await createPlan();
    expect((await markDone(plan, 0)).status).toBe(404);
    const other = await createTestUser('o@example.com', { coachId: coach.user._id, coachingStatus: 'active', timezone: TIMEZONE });
    expect((await markDone(plan, 1, other)).status).toBe(404);
    const nextWeek = await createPlan(addDays(THIS_WEEK, 7));
    expect((await markDone(nextWeek)).status).toBe(409);
  });

  it('undo sets it aside and it can be marked again', async () => {
    const plan = await createPlan();
    const done = await markDone(plan);
    const undo = await api.request('POST', `/workout-logs/${done.body.log.id}/undo-external`, { token: trainee.token });
    expect(undo.status).toBe(204);
    expect(await WorkoutLog.countDocuments({ status: 'completed' })).toBe(0);
    expect((await markDone(plan)).status).toBe(201);
  });
});
