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

// The write step of the workout-bank import (--apply). Idempotent: exercises are found by their slug,
// workouts by their bankKey — a re-run adds only what is missing and never overwrites the admin's edits.

export type MatchMap = Map<string, MatchResult>;

export interface ApplyResult {
  exercisesCreated: number;
  exercisesKept: number;
  templatesCreated: number;
  templatesKept: number;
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

function tagsFor(workout: ParsedWorkout): ('bodyweight' | 'home_friendly')[] {
  if (workout.location !== 'home') return [];
  return workout.homeEquipment === 'none' ? ['bodyweight', 'home_friendly'] : ['home_friendly'];
}

/** `replaceDrafts`: rebuild the import's workouts that are still DRAFTS (published ones are never touched). */
export async function applyWorkoutBankImport(workouts: ParsedWorkout[], matches: MatchMap, replaceDrafts = false): Promise<ApplyResult> {
  const result: ApplyResult = { exercisesCreated: 0, exercisesKept: 0, templatesCreated: 0, templatesKept: 0, exercisesTagged: 0, review: [] };
  const idByName = new Map<string, string>();
  const tagsById = new Map<string, Set<string>>();

  // 1. Every option gets a library id: a match (sure or the top unsure candidate) or a new exercise.
  for (const workout of workouts) {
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

  // 2. The workouts, as system drafts (only the admin sees them until she publishes).
  for (const workout of workouts) {
    const built = buildTemplate(workout, (option) => idByName.get(optionName(option))!);
    for (const tag of tagsFor(workout)) {
      for (const exercise of built.workout.exercises) {
        for (const id of [exercise.exerciseId, ...(exercise.alternatives ?? []).map((a) => a.exerciseId)]) {
          if (!tagsById.has(id)) tagsById.set(id, new Set());
          tagsById.get(id)!.add(tag);
        }
      }
    }
    if (replaceDrafts) await Template.deleteOne({ bankKey: built.bankKey, scope: 'system', status: 'draft' });
    if (await Template.exists({ bankKey: built.bankKey })) {
      result.templatesKept += 1;
      continue;
    }
    const review = result.review.filter((item) => item.workout === workout.title).map(({ workout: _workout, ...item }) => item);
    await Template.create({
      scope: 'system',
      status: 'draft',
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

  // 3. Home tags on every exercise a home workout uses ("משקל גוף · מתאים לבית").
  for (const [id, tags] of tagsById) {
    const update = await Exercise.updateOne({ _id: id }, { $addToSet: { tags: { $each: [...tags] } } });
    if (update.modifiedCount > 0) result.exercisesTagged += 1;
  }

  // 4. New exercises get their movement patterns and family (the picker lists families).
  if (result.exercisesCreated > 0) await regroupLibrary();
  return result;
}
