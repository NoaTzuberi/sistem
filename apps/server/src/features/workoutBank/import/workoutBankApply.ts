import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import type { BankReviewItem } from '@sistem/types';
import { Exercise } from '../../exercises/exercise.model';
import type { Equipment } from '../../exercises/exercise.constants';
import { regroupLibrary } from '../../exerciseFamilies/exerciseFamilyGrouping.service';
import { Template } from '../../templates/template.model';
import type { TemplateBankFields } from '../../templates/template.types';
import type { PlanWorkoutFields } from '../../plans/plan.types';
import type { NameOption } from './workoutBankCells';
import type { MatchResult } from './workoutBankMatch';
import { buildTemplate } from './workoutBankBuild';
import { detectEquipment, type BankEquipment, type ParsedWorkout } from './workoutBankSheets';

// The write step of the workout-bank import (--apply), and its read-only plan (the dry run's counts).
// Idempotent: a workout is created only when its bankKey is not in the database (a re-run creates nothing, and
// never touches a coach's own templates or a workout the admin edited); exercises are resolved — matched, or
// found / created by their slug — only for the workouts being created. Home tags come from the STORED import
// workouts, so a second run tags nothing new.

export type MatchMap = Map<string, MatchResult>;

export interface ImportOptions {
  /** Rebuild the import's workouts that are still DRAFTS (published ones are never touched). */
  replaceDrafts?: boolean;
  /** Create the new workouts as published (coaches see them at once) instead of drafts. */
  publish?: boolean;
}

export interface ImportPlan {
  /** Sheet workouts not in the database yet (they will be created). */
  toCreate: ParsedWorkout[];
  /** Already there (kept as they are). */
  kept: number;
  /** Drafts that --replace-drafts would rebuild (counted in toCreate). */
  draftsReplaced: number;
  /** Exercise names that will be created (no library match, no exercise with their slug). */
  exercisesToCreate: string[];
}

export interface ApplyResult {
  exercisesCreated: number;
  exercisesKept: number;
  templatesCreated: number;
  templatesKept: number;
  draftsReplaced: number;
  status: 'draft' | 'published';
  exercisesTagged: number;
  review: (BankReviewItem & { workout: string })[];
}

const TO_LIBRARY_EQUIPMENT: Partial<Record<BankEquipment, Equipment>> = {
  barbell: 'barbell',
  smith: 'machine',
  machines: 'machine',
  cables: 'cable',
  dumbbells: 'dumbbell',
  bands: 'resistance_band',
  loop_band: 'resistance_band',
  trx: 'other',
  bottles: 'other',
  bench: 'other',
};

/** A stable slug: the Latin name, or a short hash of a Hebrew one. */
export function bankSlug(name: string): string {
  const latin = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `wb-${latin || `he-${createHash('sha1').update(name).digest('hex').slice(0, 10)}`}`;
}

function optionName(option: NameOption): string {
  return (option.en ?? option.he ?? '').trim();
}

function bankKeyOf(workout: ParsedWorkout): string {
  return `sheet:${workout.key}`;
}

function needsCreating(option: NameOption, matches: MatchMap): boolean {
  const match = option.en ? matches.get(option.en) : undefined;
  return !(match && match.status !== 'create' && match.best);
}

/** Read-only: what an --apply would create (the dry run's counts). */
export async function planWorkoutBankImport(workouts: ParsedWorkout[], matches: MatchMap, options: ImportOptions = {}): Promise<ImportPlan> {
  const keys = workouts.map(bankKeyOf);
  const stored = await Template.find({ bankKey: { $in: keys } }).select('bankKey scope status').lean();
  const byKey = new Map(stored.map((template) => [template.bankKey, template]));
  let draftsReplaced = 0;
  const toCreate = workouts.filter((workout) => {
    const existing = byKey.get(bankKeyOf(workout));
    if (!existing) return true;
    if (options.replaceDrafts && existing.scope === 'system' && existing.status === 'draft') {
      draftsReplaced += 1;
      return true;
    }
    return false;
  });
  const names = new Set<string>();
  for (const workout of toCreate)
    for (const row of workout.rows)
      for (const part of row.name.parts) for (const option of part.options) if (optionName(option) && needsCreating(option, matches)) names.add(optionName(option));
  const existingSlugs = new Set((await Exercise.find({ slug: { $in: [...names].map(bankSlug) } }).select('slug').lean()).map((exercise) => exercise.slug));
  return {
    toCreate,
    kept: workouts.length - toCreate.length,
    draftsReplaced,
    exercisesToCreate: [...names].filter((name) => !existingSlugs.has(bankSlug(name))),
  };
}

/** Home tags on every exercise an imported home workout uses ("משקל גוף · מתאים לבית"), from the stored workouts. */
async function tagHomeExercises(): Promise<number> {
  const imported = await Template.find({ scope: 'system', bankKey: /^sheet:/, 'bank.location': 'home' }).select('bank.homeEquipment workouts').lean();
  const idsByTag: Record<'bodyweight' | 'home_friendly', Set<string>> = { bodyweight: new Set(), home_friendly: new Set() };
  for (const template of imported) {
    for (const exercise of template.workouts[0]?.exercises ?? []) {
      for (const id of [exercise.exerciseId, ...(exercise.alternatives ?? []).map((alternative) => alternative.exerciseId)].map(String)) {
        idsByTag.home_friendly.add(id);
        if (template.bank?.homeEquipment === 'none') idsByTag.bodyweight.add(id);
      }
    }
  }
  const tagged = new Set<string>();
  for (const tag of ['bodyweight', 'home_friendly'] as const) {
    const ids = [...idsByTag[tag]];
    // Only exercises still without the tag: a second run changes nothing.
    const missing = await Exercise.find({ _id: { $in: ids }, tags: { $ne: tag } }).select('_id').lean();
    if (missing.length === 0) continue;
    await Exercise.updateMany({ _id: { $in: missing.map((exercise) => exercise._id) } }, { $addToSet: { tags: tag } });
    for (const exercise of missing) tagged.add(String(exercise._id));
  }
  return tagged.size;
}

export async function applyWorkoutBankImport(workouts: ParsedWorkout[], matches: MatchMap, options: ImportOptions = {}): Promise<ApplyResult> {
  const plan = await planWorkoutBankImport(workouts, matches, options);
  const status = options.publish ? 'published' : 'draft';
  const result: ApplyResult = {
    exercisesCreated: 0,
    exercisesKept: 0,
    templatesCreated: 0,
    templatesKept: plan.kept,
    draftsReplaced: plan.draftsReplaced,
    status,
    exercisesTagged: 0,
    review: [],
  };
  const idByName = new Map<string, string>();

  // 1. Every option of a workout being created gets a library id: a match (sure or the top unsure
  //    candidate), an exercise with its slug, or a new exercise (needsReview).
  for (const workout of plan.toCreate) {
    for (const row of workout.rows) {
      for (const part of row.name.parts) {
        for (const option of part.options) {
          const name = optionName(option);
          if (!name || idByName.has(name)) continue;
          const match = option.en ? matches.get(option.en) : undefined;
          if (match && match.status !== 'create' && match.best) {
            idByName.set(name, match.best.id);
            if (match.status === 'unsure') {
              result.review.push({
                workout: workout.title,
                row: row.row,
                sheetName: option.he ? `${option.he} (${option.en})` : option.en!,
                chosen: match.best.name,
                others: match.candidates.slice(1).map((candidate) => candidate.name),
              });
            }
            continue;
          }
          const slug = bankSlug(name);
          const existing = await Exercise.findOne({ slug }).select('_id').lean();
          if (existing) {
            idByName.set(name, String(existing._id));
            result.exercisesKept += 1;
            continue;
          }
          const equipment = detectEquipment(`${name} ${row.equipmentText ?? ''}`, workout.location, workout.homeEquipment)
            .map((id) => (id === 'none' ? 'bodyweight' : TO_LIBRARY_EQUIPMENT[id]))
            .filter((id): id is Equipment => Boolean(id));
          const created = await Exercise.create({
            slug,
            name,
            aliases: option.en && option.he ? [option.he] : [],
            equipment: [...new Set(equipment.length ? equipment : ['bodyweight' as Equipment])],
            difficulty: workout.level === 'experienced' ? 'intermediate' : 'beginner',
            movementType: workout.subcategory === 'warmup' ? 'mobility' : workout.subcategory === 'aerobic' ? 'cardio' : 'strength',
            source: { provider: 'sistem', dataset: 'workout-bank', originalTitle: part.label, importedAt: new Date() },
            reviewStatus: 'imported',
            isActive: true,
            needsReview: true,
          });
          idByName.set(name, String(created._id));
          result.exercisesCreated += 1;
        }
      }
    }
  }

  // 2. The missing workouts — as drafts (only the admin sees them) or, with --publish, published.
  for (const workout of plan.toCreate) {
    const built = buildTemplate(workout, (option) => idByName.get(optionName(option))!);
    // Only an unpublished system draft is ever replaced; a coach's own template has no bankKey.
    if (options.replaceDrafts) await Template.deleteOne({ bankKey: built.bankKey, scope: 'system', status: 'draft' });
    if (await Template.exists({ bankKey: built.bankKey })) {
      result.templatesKept += 1;
      continue;
    }
    const review = result.review.filter((item) => item.workout === workout.title).map(({ workout: _workout, ...item }) => item);
    await Template.create({
      scope: 'system',
      status,
      type: 'workout',
      name: built.name,
      description: built.description,
      workouts: [
        {
          ...built.workout,
          exercises: built.workout.exercises.map((exercise) => ({
            ...exercise,
            exerciseId: new Types.ObjectId(exercise.exerciseId),
            ...(exercise.alternatives
              ? { alternatives: exercise.alternatives.map((a) => ({ ...a, exerciseId: new Types.ObjectId(a.exerciseId) })) }
              : {}),
          })),
        } as unknown as PlanWorkoutFields,
      ],
      bank: { ...built.bank, ...(review.length ? { review } : {}) } as TemplateBankFields,
      bankKey: built.bankKey,
    });
    result.templatesCreated += 1;
  }

  // 3. Home tags, from every stored import workout (idempotent).
  result.exercisesTagged = await tagHomeExercises();

  // 4. New exercises get their movement patterns and family (the picker lists families).
  if (result.exercisesCreated > 0) await regroupLibrary();
  return result;
}
