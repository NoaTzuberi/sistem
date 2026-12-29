import { Types, type QueryFilter } from 'mongoose';
import type { BankListResponse, BankReviewItem, BankTemplate, BankTemplateSummary, PlanWorkout } from '@sistem/types';
import { LocalizedError } from '../../i18n';
import { findCoachLibraryIds, getExerciseFactsByIds } from '../exercises/exercise.service';
import { toPublicWorkout } from '../plans/plan.service';
import type { PlanWorkoutFields } from '../plans/plan.types';
import type { PlanWorkoutInputFields } from '../plans/plan.validation';
import { Template } from '../templates/template.model';
import type { TemplateBankFields, TemplateDocument } from '../templates/template.types';
import { User } from '../users/user.model';
import { MAX_OWN_TEMPLATES } from './workoutBank.constants';
import { bankEquipmentOf, estimateWorkoutMinutes, workoutSetCount } from './workoutBankStats';
import type { BankFieldsValue, BankSaveValue } from './workoutBank.validation';

// The workout bank (Dec 29). System workouts (no coach) are the admin's: coaches see them once published;
// a coach's own workouts are hers only. Everything copies into a plan as a plan workout.

export class BankNotFoundError extends LocalizedError {}
export class BankForbiddenError extends LocalizedError {}
export class BankValidationError extends LocalizedError {}

type StoredWorkout = PlanWorkoutFields & { _id: Types.ObjectId };
type LeanTemplate = TemplateDocument & { _id: Types.ObjectId };

export interface BankViewer {
  userId: string;
  isAdmin: boolean;
}

export async function bankViewer(userId: string): Promise<BankViewer> {
  const user = await User.findById(userId).select('roles').lean();
  return { userId, isAdmin: Boolean(user?.roles.includes('admin')) };
}

type Filter = QueryFilter<TemplateDocument>;

function systemFilter(viewer: BankViewer): Filter {
  return { scope: 'system', type: 'workout', ...(viewer.isAdmin ? {} : { status: 'published' as const }) };
}

function mineFilter(viewer: BankViewer): Filter {
  return { scope: 'coach', type: 'workout', coachId: new Types.ObjectId(viewer.userId), bank: { $exists: true } };
}

function toSummary(template: LeanTemplate): BankTemplateSummary {
  const bank = template.bank!;
  const exercises = template.workouts[0]?.exercises ?? [];
  return {
    id: String(template._id),
    scope: template.scope,
    status: template.status,
    title: template.name,
    ...(bank.kicker ? { kicker: bank.kicker } : {}),
    ...(template.description ? { description: template.description } : {}),
    location: bank.location,
    ...(bank.homeEquipment ? { homeEquipment: bank.homeEquipment } : {}),
    subcategory: bank.subcategory,
    focus: bank.focus ?? [],
    level: bank.level,
    equipment: bank.equipment ?? [],
    ...(bank.durationMin ? { durationMin: bank.durationMin } : {}),
    ...(bank.circuit ? { circuit: bank.circuit } : {}),
    exerciseCount: exercises.length,
    setCount: workoutSetCount(exercises),
    updatedAt: template.updatedAt.toISOString(),
  };
}

/** The workout as a plan workout, with library facts on every exercise and alternative. */
async function toBankWorkout(workout: StoredWorkout): Promise<PlanWorkout> {
  const publicWorkout = toPublicWorkout(workout);
  const ids = new Set<string>();
  for (const exercise of workout.exercises) {
    ids.add(String(exercise.exerciseId));
    for (const alternative of exercise.alternatives ?? []) ids.add(String(alternative.exerciseId));
  }
  const facts = await getExerciseFactsByIds([...ids]);
  return {
    ...publicWorkout,
    exercises: publicWorkout.exercises.map((exercise, index) => {
      const alternatives = workout.exercises[index].alternatives ?? [];
      return {
        ...exercise,
        exercise: facts.get(exercise.exerciseId),
        ...(alternatives.length
          ? {
              alternatives: alternatives.map((alternative) => ({
                exerciseId: String(alternative.exerciseId),
                ...(alternative.label ? { label: alternative.label } : {}),
                exercise: facts.get(String(alternative.exerciseId)),
              })),
            }
          : {}),
      };
    }),
  };
}

function canRead(template: LeanTemplate, viewer: BankViewer): boolean {
  if (template.scope === 'system') return template.status === 'published' || viewer.isAdmin;
  return String(template.coachId) === viewer.userId;
}

async function findReadable(id: string, viewer: BankViewer): Promise<LeanTemplate> {
  const template = await Template.findOne({ _id: id, type: 'workout', bank: { $exists: true } }).lean<LeanTemplate>();
  if (!template || !canRead(template, viewer)) throw new BankNotFoundError('bank_not_found');
  return template;
}

export async function listBank(viewer: BankViewer, scope: 'system' | 'mine'): Promise<BankListResponse> {
  // Warm-ups are offered inside a workout (the "add a warm-up" switch), not as cards.
  const notWarmup: Filter = { 'bank.subcategory': { $ne: 'warmup' as const } };
  const [items, system, mine] = await Promise.all([
    Template.find({ ...(scope === 'system' ? systemFilter(viewer) : mineFilter(viewer)), ...notWarmup })
      .sort(scope === 'system' ? { createdAt: 1, _id: 1 } : { updatedAt: -1 })
      .lean<LeanTemplate[]>(),
    Template.countDocuments({ ...systemFilter(viewer), ...notWarmup }),
    Template.countDocuments({ ...mineFilter(viewer), ...notWarmup }),
  ]);
  return { items: items.map(toSummary), counts: { system, mine } };
}

export async function getBankTemplate(id: string, viewer: BankViewer): Promise<BankTemplate> {
  const template = await findReadable(id, viewer);
  const bank = template.bank!;
  const warmup =
    bank.subcategory === 'warmup'
      ? null
      : await Template.findOne({
          ...systemFilter(viewer),
          'bank.subcategory': 'warmup',
          'bank.location': bank.location,
          ...(bank.homeEquipment ? { 'bank.homeEquipment': bank.homeEquipment } : {}),
        }).lean<LeanTemplate>();
  return {
    ...toSummary(template),
    workout: await toBankWorkout(template.workouts[0]),
    warmup: warmup ? { id: String(warmup._id), title: warmup.name, workout: await toBankWorkout(warmup.workouts[0]) } : null,
    ...(viewer.isAdmin && Array.isArray(bank.review) ? { review: bank.review as BankReviewItem[] } : {}),
  };
}

function storedWorkout(input: PlanWorkoutInputFields, title: string) {
  const { id: _id, exercises, dayOfWeek: _day, bankTemplateId: _bank, bankSubcategory: _type, ...workout } = input;
  return {
    ...workout,
    title,
    order: 0,
    exercises: exercises.map(({ id: _exerciseId, ...exercise }) => exercise),
  };
}

async function checkLibrary(workout: PlanWorkoutInputFields): Promise<void> {
  const ids = [...new Set(workout.exercises.map((exercise) => exercise.exerciseId))];
  const allowed = await findCoachLibraryIds(ids);
  if (ids.some((id) => !allowed.has(id))) throw new BankValidationError('plan_exercise_not_in_library');
}

async function bankFieldsFor(value: BankSaveValue, base: TemplateBankFields | undefined, workout: PlanWorkoutInputFields | undefined): Promise<TemplateBankFields> {
  const location = value.location ?? base?.location ?? 'gym';
  const homeEquipment = location === 'home' ? (value.homeEquipment ?? base?.homeEquipment ?? 'none') : undefined;
  let equipment = base?.equipment ?? [];
  let durationMin = base?.durationMin;
  if (workout) {
    const facts = await getExerciseFactsByIds(workout.exercises.map((exercise) => exercise.exerciseId));
    equipment = bankEquipmentOf(workout.exercises.map((exercise) => facts.get(exercise.exerciseId)?.equipment ?? []));
    durationMin = estimateWorkoutMinutes(workout.exercises);
  }
  return {
    location,
    ...(homeEquipment ? { homeEquipment } : {}),
    subcategory: value.subcategory ?? base?.subcategory ?? 'full_body',
    level: value.level ?? base?.level ?? 'any',
    focus: base?.focus ?? [],
    equipment,
    ...(durationMin ? { durationMin } : {}),
    // Her own copy keeps the timed-block card of a circuit she copied.
    ...(base?.circuit ? { circuit: base.circuit } : {}),
  };
}

async function assertRoom(viewer: BankViewer): Promise<void> {
  if ((await Template.countDocuments(mineFilter(viewer))) >= MAX_OWN_TEMPLATES) throw new BankValidationError('bank_limit', { max: MAX_OWN_TEMPLATES });
}

/** "שמירה לבנק שלי": a plan workout into her bank. A workout copied from the bank keeps that one's fields. */
export async function saveToBank(viewer: BankViewer, value: BankSaveValue, sourceTemplateId?: string): Promise<BankTemplateSummary> {
  const workout = value.workout!;
  await assertRoom(viewer);
  await checkLibrary(workout);
  let base: TemplateBankFields | undefined;
  const sourceId = sourceTemplateId ?? workout.bankTemplateId;
  if (sourceId) {
    const source = await Template.findOne({ _id: sourceId, type: 'workout' }).lean<LeanTemplate>();
    if (source?.bank && canRead(source, viewer)) base = source.bank;
  }
  const title = value.title ?? workout.title;
  const created = await Template.create({
    coachId: viewer.userId,
    scope: 'coach',
    status: 'published',
    type: 'workout',
    name: title,
    workouts: [storedWorkout(workout, title)],
    bank: await bankFieldsFor(value, base, workout),
  });
  return toSummary(created.toObject() as LeanTemplate);
}

/** "שכפול ועריכה": a copy into her bank (from Sistem's or her own). */
export async function duplicateToMine(viewer: BankViewer, id: string): Promise<BankTemplateSummary> {
  const source = await findReadable(id, viewer);
  await assertRoom(viewer);
  const { _id: _workoutId, exercises, ...workout } = source.workouts[0];
  const { source: _source, review: _review, ...bank } = source.bank!;
  const created = await Template.create({
    coachId: viewer.userId,
    scope: 'coach',
    status: 'published',
    type: 'workout',
    name: source.name,
    description: source.description,
    workouts: [{ ...workout, exercises: exercises.map(({ _id: _exerciseId, ...exercise }) => exercise) }],
    bank: { ...bank, ...(source.bank?.kicker ? { kicker: source.bank.kicker } : {}) },
  });
  return toSummary(created.toObject() as LeanTemplate);
}

async function findOwn(id: string, viewer: BankViewer) {
  const template = await Template.findOne({ _id: id, type: 'workout', bank: { $exists: true } });
  if (!template) throw new BankNotFoundError('bank_not_found');
  // Sistem's workouts are edited by the admin only; a coach edits only her own.
  const isOwn = template.scope === 'coach' && String(template.coachId) === viewer.userId;
  if (!isOwn && !(template.scope === 'system' && viewer.isAdmin)) throw new BankForbiddenError('bank_not_yours');
  return template;
}

export async function updateBankTemplate(viewer: BankViewer, id: string, value: BankSaveValue): Promise<BankTemplate> {
  const template = await findOwn(id, viewer);
  if (value.workout) await checkLibrary(value.workout);
  const title = value.title ?? template.name;
  const bank = await bankFieldsFor(value, template.bank ? (template.toObject().bank as TemplateBankFields) : undefined, value.workout);
  const kept = template.bank ? (template.toObject().bank as TemplateBankFields) : undefined;
  template.set('name', title);
  template.set('bank', { ...kept, ...bank });
  if (value.workout) template.set('workouts', [storedWorkout(value.workout, title)]);
  else if (template.workouts[0]) template.workouts[0].title = title;
  await template.save();
  return getBankTemplate(id, viewer);
}

export async function deleteBankTemplate(viewer: BankViewer, id: string): Promise<void> {
  const template = await findOwn(id, viewer);
  if (template.scope === 'system') throw new BankForbiddenError('bank_not_yours');
  await template.deleteOne();
}

/** Admin: publish (coaches see it) or hide a system workout. */
export async function setBankStatus(id: string, status: 'draft' | 'published'): Promise<BankTemplateSummary> {
  const template = await Template.findOneAndUpdate({ _id: id, scope: 'system', type: 'workout' }, { $set: { status } }, { returnDocument: 'after' }).lean<LeanTemplate>();
  if (!template) throw new BankNotFoundError('bank_not_found');
  return toSummary(template);
}

export type { BankFieldsValue };
