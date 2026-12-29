import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { connectTestDatabase, disconnectTestDatabase, clearTestDatabase } from '../../exercises/__tests__/testDb';
import { startApiTestClient, createTestUser } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';
import { Exercise } from '../../exercises/exercise.model';
import { Template } from '../../templates/template.model';
import { Plan } from '../../plans/plan.model';
import { currentWeekStart } from '../../plans/planWeek';
import { buildTemplate, splitTitle } from '../import/workoutBankBuild';
import { applyWorkoutBankImport, planWorkoutBankImport } from '../import/workoutBankApply';
import { parseExerciseName } from '../import/workoutBankCells';
import type { ParsedWorkout } from '../import/workoutBankSheets';
import type { Equipment } from '../../exercises/exercise.constants';
import type { BankSubcategory } from '@sistem/types';

type TestUser = Awaited<ReturnType<typeof createTestUser>>;

let api: ApiTestClient;
let coach: TestUser;
let otherCoach: TestUser;
let admin: TestUser;
let trainee: TestUser;
let squat: string;
let lunge: string;
let bridge: string;

async function createExercise(name: string, equipment: Equipment[] = ['barbell']): Promise<string> {
  const exercise = await Exercise.create({
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    primaryMuscles: ['quadriceps'],
    equipment,
    difficulty: 'beginner',
    movementType: 'strength',
    source: { provider: 'kaggle', dataset: 'test', importedAt: new Date() },
  });
  return String(exercise._id);
}

function workoutPayload() {
  return {
    title: 'ישבן א׳',
    dayOfWeek: 4,
    exercises: [
      {
        exerciseId: bridge,
        label: 'הרמות אגן חד-רגליות',
        sets: 4,
        reps: 12,
        repsMax: 15,
        perSide: 'leg',
        restSec: 60,
        restMaxSec: 90,
        alternatives: [{ exerciseId: squat, label: 'סקוואט' }],
      },
      { exerciseId: lunge, sets: 3, setsMin: 2, reps: 10, repsUnit: 'steps', restSec: 60 },
    ],
  };
}

async function createSystemTemplate(status: 'draft' | 'published', subcategory: BankSubcategory = 'glutes', fields: Record<string, unknown> = {}) {
  const template = await Template.create({
    scope: 'system',
    status,
    type: 'workout',
    name: subcategory === 'warmup' ? 'חימום דינמי' : 'פלג גוף תחתון א׳',
    workouts: [{ title: 'x', order: 0, exercises: [{ exerciseId: squat, sets: 3, reps: 10, restSec: 90 }] }],
    bank: { location: 'home', homeEquipment: 'none', subcategory, level: 'any', focus: ['glutes'], equipment: ['none'], durationMin: 30 },
    ...fields,
  });
  return String(template._id);
}

describe('workout bank — import build (pure)', () => {
  const base: ParsedWorkout = {
    key: 'f|s|w',
    title: 'אופציה 1: פלג גוף תחתון א׳',
    source: { file: 'f', sheet: 's', firstRow: 6, lastRow: 7 },
    location: 'gym',
    subcategory: 'lower',
    focus: ['glutes'],
    level: 'beginner',
    equipment: ['smith'],
    warnings: [],
    rows: [],
  };

  it('splits the kicker, keeps her Hebrew as the label and other options as alternatives', () => {
    const workout: ParsedWorkout = {
      ...base,
      rows: [
        {
          row: 14,
          name: parseExerciseName('סטפ-אפ גבוה על קופסה עם משקולות (Weighted Step-Up) או סקוואט בולגרי'),
          sets: { min: 3, max: 3, unit: 'sets' },
          target: { kind: 'reps', min: 10, max: 10, unit: 'reps', perSide: 'leg' },
          rest: { minSec: 90, maxSec: 120 },
          notes: 'הטיה קלה',
          optional: false,
          raw: {},
        },
      ],
    };
    // The name stays exactly as written; the kicker is only its part before the colon.
    expect(splitTitle(workout)).toEqual({ kicker: 'אופציה 1', title: 'אופציה 1: פלג גוף תחתון א׳' });
    const built = buildTemplate(workout, (option) => option.en ?? option.he ?? '?');
    expect(built.workout.exercises[0]).toMatchObject({
      exerciseId: 'Weighted Step-Up',
      label: 'סטפ-אפ גבוה על קופסה עם משקולות',
      alternatives: [{ exerciseId: 'סקוואט בולגרי', label: 'סקוואט בולגרי' }],
      sets: 3,
      reps: 10,
      perSide: 'leg',
      restSec: 90,
      restMaxSec: 120,
      notes: 'הטיה קלה',
    });
    expect(built.name).toBe('אופציה 1: פלג גוף תחתון א׳');
  });

  it('a sets range plays its top; a pair row is a superset with rest after it', () => {
    const built = buildTemplate(
      {
        ...base,
        rows: [
          {
            row: 14,
            name: parseExerciseName('פשיטת מרפק (Rope Tricep Pushdown) + כיפוף מרפק (Cable Bicep Curl)'),
            sets: { min: 2, max: 3, unit: 'sets' },
            target: { kind: 'reps', min: 12, max: 15, unit: 'reps', perSide: 'exercise' },
            rest: { minSec: 60, maxSec: 60, when: 'after_superset' },
            optional: true,
            raw: {},
          },
        ],
      },
      (option) => option.en!,
    );
    expect(built.workout.exercises.map((e) => [e.sets, e.setsMin, e.supersetGroup, e.restSec])).toEqual([
      [3, 2, 'A', 0],
      [3, 2, 'A', 60],
    ]);
  });

  it('EMOM = one interval superset of rounds × work / rest; AMRAP = rounds with rest after the last station', () => {
    const station = (n: number) => ({
      row: n,
      name: parseExerciseName(`תחנה (Move ${n})`),
      sets: { min: 6, max: 6, unit: 'rounds' as const },
      target: { kind: 'time' as const, minSec: 40, maxSec: 40 },
      rest: { minSec: 20, maxSec: 20 },
      optional: false,
      raw: {},
    });
    const emom = buildTemplate(
      { ...base, title: 'EMOM', location: 'home', homeEquipment: 'none', subcategory: 'aerobic', circuit: { kind: 'interval', rounds: 6, workSec: 40, restSec: 20, totalMin: 24 }, rows: [station(1), station(2)] },
      (option) => option.en!,
    );
    expect(emom.workout.exercises.every((e) => e.interval && e.sets === 6 && e.durationSec === 40 && e.restSec === 20 && e.supersetGroup === 'A')).toBe(true);
    const amrap = buildTemplate(
      {
        ...base,
        title: 'AMRAP',
        sectionTitle: '7. AMRAP (20 דקות – 4 בלוקים של 4 דקות)',
        location: 'home',
        homeEquipment: 'none',
        subcategory: 'aerobic',
        circuit: { kind: 'amrap', blocks: 4, blockSec: 240, restBetweenBlocksSec: 60 },
        rows: [station(1), station(2)],
      },
      (option) => option.en!,
    );
    expect(amrap.workout.exercises.map((e) => [e.sets, e.interval, e.restSec])).toEqual([
      [4, undefined, 0],
      [4, undefined, 60],
    ]);
    expect(amrap.workout.notes).toContain('AMRAP');
  });
});

describe('workout bank — API', () => {
  beforeAll(async () => {
    await connectTestDatabase();
    api = await startApiTestClient();
    await Promise.all([Template.init(), Plan.init()]);
  });

  afterAll(async () => {
    await api.close();
    await disconnectTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    coach = await createTestUser('coach@example.com', { role: 'coach' });
    otherCoach = await createTestUser('other@example.com', { role: 'coach' });
    admin = await createTestUser('admin@example.com', { roles: ['admin', 'coach'] });
    trainee = await createTestUser('maya@example.com', {
      coachId: coach.user._id,
      onboardingStatus: 'completed',
      onboardingCompletedAt: new Date(),
      timezone: 'Asia/Jerusalem',
    });
    squat = await createExercise('Barbell Squat');
    lunge = await createExercise('Walking Lunge', ['dumbbell']);
    bridge = await createExercise('Single-Leg Glute Bridge', ['bodyweight']);
  });

  it('a Sistem draft is the admin’s only; publishing shows it to coaches; warm-ups are not cards', async () => {
    const id = await createSystemTemplate('draft');
    await createSystemTemplate('published', 'warmup');
    const asCoach = await api.request('GET', '/coach/workout-bank', { token: coach.token });
    expect(asCoach.body).toMatchObject({ items: [], counts: { system: 0, mine: 0 } });
    expect((await api.request('GET', `/coach/workout-bank/${id}`, { token: coach.token })).status).toBe(404);

    const asAdmin = await api.request('GET', '/coach/workout-bank', { token: admin.token });
    expect(asAdmin.body.items.map((item: { id: string; status: string }) => [item.id, item.status])).toEqual([[id, 'draft']]);
    expect((await api.request('PATCH', `/admin/workout-bank/${id}/status`, { token: coach.token, body: { status: 'published' } })).status).toBe(403);
    expect((await api.request('PATCH', `/admin/workout-bank/${id}/status`, { token: admin.token, body: { status: 'published' } })).status).toBe(200);

    const detail = await api.request('GET', `/coach/workout-bank/${id}`, { token: coach.token });
    expect(detail.status).toBe(200);
    expect(detail.body.template).toMatchObject({ id, location: 'home', exerciseCount: 1, setCount: 3, warmup: { title: 'חימום דינמי' } });
    expect(detail.body.template.workout.exercises[0].exercise.name).toBe('Barbell Squat');
  });

  it('“save to my bank” keeps her names, ranges and alternatives; another coach never sees it', async () => {
    const saved = await api.request('POST', '/coach/workout-bank', { token: coach.token, body: { workout: workoutPayload(), location: 'home' } });
    expect(saved.status).toBe(201);
    expect(saved.body.template).toMatchObject({ scope: 'coach', location: 'home', homeEquipment: 'none', exerciseCount: 2, setCount: 7 });
    expect(saved.body.template.equipment.sort()).toEqual(['dumbbells']);
    const id = saved.body.template.id;

    const detail = await api.request('GET', `/coach/workout-bank/${id}`, { token: coach.token });
    expect(detail.body.template.workout.exercises[0]).toMatchObject({
      label: 'הרמות אגן חד-רגליות',
      perSide: 'leg',
      restMaxSec: 90,
      alternatives: [{ exerciseId: squat, label: 'סקוואט', exercise: { name: 'Barbell Squat' } }],
    });
    expect(detail.body.template.workout.exercises[1]).toMatchObject({ setsMin: 2, sets: 3, repsUnit: 'steps' });

    const mine = await api.request('GET', '/coach/workout-bank?scope=mine', { token: coach.token });
    expect(mine.body.counts.mine).toBe(1);
    expect((await api.request('GET', `/coach/workout-bank/${id}`, { token: otherCoach.token })).status).toBe(404);
    expect((await api.request('DELETE', `/coach/workout-bank/${id}`, { token: otherCoach.token })).status).toBe(403);
    expect((await api.request('DELETE', `/coach/workout-bank/${id}`, { token: coach.token })).status).toBe(204);
  });

  it('duplicates a Sistem workout into hers; she can rename it but never edit Sistem’s', async () => {
    const id = await createSystemTemplate('published');
    expect((await api.request('PUT', `/coach/workout-bank/${id}`, { token: coach.token, body: { title: 'שלי' } })).status).toBe(403);
    const copy = await api.request('POST', `/coach/workout-bank/${id}/duplicate`, { token: coach.token });
    expect(copy.status).toBe(201);
    expect(copy.body.template).toMatchObject({ scope: 'coach', title: 'פלג גוף תחתון א׳', subcategory: 'glutes' });
    const renamed = await api.request('PUT', `/coach/workout-bank/${copy.body.template.id}`, { token: coach.token, body: { title: 'ישבן שלי', level: 'beginner' } });
    expect(renamed.body.template).toMatchObject({ title: 'ישבן שלי', level: 'beginner' });
  });

  it('refuses a bad range and an empty workout', async () => {
    const bad = workoutPayload();
    bad.exercises[0].restMaxSec = 30;
    expect((await api.request('POST', '/coach/workout-bank', { token: coach.token, body: { workout: bad } })).status).toBe(400);
    expect((await api.request('POST', '/coach/workout-bank', { token: coach.token, body: { workout: { title: 'x', exercises: [] } } })).status).toBe(400);
  });

  it('a plan workout keeps the bank fields; trainees never see alternatives or the bank link', async () => {
    const templateId = await createSystemTemplate('published');
    const draft = await api.request('POST', `/coach/trainees/${trainee.id}/plans`, { token: coach.token, body: { weekStartDate: currentWeekStart('Asia/Jerusalem') } });
    const planId = draft.body.plan.id;
    const saved = await api.request('PUT', `/coach/trainees/${trainee.id}/plans/${planId}`, {
      token: coach.token,
      body: { workouts: [{ ...workoutPayload(), bankTemplateId: templateId }] },
    });
    expect(saved.status).toBe(200);
    const workout = saved.body.plan.workouts[0];
    expect(workout.bankTemplateId).toBe(templateId);
    expect(workout.exercises[0]).toMatchObject({ label: 'הרמות אגן חד-רגליות', restMaxSec: 90, alternatives: [{ exerciseId: squat }] });

    await api.request('POST', `/coach/trainees/${trainee.id}/plans/${planId}/publish`, { token: coach.token });
    const hers = await api.request('GET', `/plans/${planId}`, { token: trainee.token });
    const exercise = hers.body.plan.workouts[0].exercises[0];
    expect(exercise).toMatchObject({ label: 'הרמות אגן חד-רגליות', perSide: 'leg' });
    expect(exercise.alternatives).toBeUndefined();
    expect(hers.body.plan.workouts[0].bankTemplateId).toBeUndefined();
  });

  it('the import with --publish creates published workouts + missing exercises once; a re-run changes nothing; coach templates stay', async () => {
    const own = await api.request('POST', '/coach/workout-bank', { token: coach.token, body: { workout: workoutPayload() } });
    const parsedHome: ParsedWorkout = {
      key: 'f.xlsx|home|w1',
      title: "פלג גוף תחתון – דגש ישבן א'",
      source: { file: 'f.xlsx', sheet: 'home', firstRow: 15, lastRow: 16 },
      location: 'home',
      homeEquipment: 'none',
      subcategory: 'glutes',
      focus: ['glutes'],
      level: 'any',
      equipment: ['none'],
      warnings: [],
      rows: [
        { row: 15, name: parseExerciseName('גשר (Single-Leg Glute Bridge)'), sets: { min: 4, max: 4, unit: 'sets' }, target: { kind: 'reps', min: 12, max: 15, unit: 'reps' }, rest: { minSec: 60, maxSec: 90 }, optional: false, raw: {} },
        { row: 16, name: parseExerciseName('צדפה (Clamshell)'), sets: { min: 3, max: 3, unit: 'sets' }, target: { kind: 'reps', min: 15, max: 20, unit: 'reps' }, rest: { minSec: 60, maxSec: 60 }, optional: false, raw: {} },
      ],
    };
    const matches = new Map([
      ['Single-Leg Glute Bridge', { query: 'Single-Leg Glute Bridge', status: 'matched' as const, best: { id: bridge, name: 'Single-Leg Glute Bridge', score: 1 }, candidates: [] }],
      ['Clamshell', { query: 'Clamshell', status: 'create' as const, candidates: [] }],
    ]);

    const plan = await planWorkoutBankImport([parsedHome], matches, { publish: true });
    expect(plan.toCreate).toHaveLength(1);
    expect(plan.exercisesToCreate).toEqual(['Clamshell']);

    const first = await applyWorkoutBankImport([parsedHome], matches, { publish: true });
    expect(first).toMatchObject({ templatesCreated: 1, exercisesCreated: 1, status: 'published' });
    const stored = await Template.findOne({ bankKey: 'sheet:f.xlsx|home|w1' }).lean();
    expect(stored?.status).toBe('published');
    const clamshell = await Exercise.findOne({ name: 'Clamshell' }).lean();
    expect(clamshell).toMatchObject({ needsReview: true });
    expect(clamshell?.tags?.sort()).toEqual(['bodyweight', 'home_friendly']);
    expect((await Exercise.findById(bridge).lean())?.tags?.sort()).toEqual(['bodyweight', 'home_friendly']);
    // Coaches see it at once.
    expect((await api.request('GET', '/coach/workout-bank', { token: coach.token })).body.counts.system).toBe(1);

    const second = await applyWorkoutBankImport([parsedHome], matches, { publish: true });
    expect(second).toMatchObject({ templatesCreated: 0, templatesKept: 1, exercisesCreated: 0, exercisesTagged: 0 });
    expect(await Template.countDocuments({ scope: 'system' })).toBe(1);
    expect(await Exercise.countDocuments({ name: 'Clamshell' })).toBe(1);
    // Her own template is untouched (also with --replace-drafts: only system drafts are rebuilt).
    await applyWorkoutBankImport([parsedHome], matches, { publish: true, replaceDrafts: true });
    expect(await Template.exists({ _id: own.body.template.id })).toBeTruthy();
    expect((await Template.findOne({ bankKey: 'sheet:f.xlsx|home|w1' }).lean())?._id).toEqual(stored?._id);
  });
});
