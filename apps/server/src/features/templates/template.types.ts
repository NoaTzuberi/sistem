import type { Types } from 'mongoose';
import type { PlanWorkoutFields } from '../plans/plan.types';
import type { MealFields, TipFields } from '../nutrition/nutrition.types';
import type { TemplateType } from './template.constants';
import type {
  BANK_EQUIPMENT_IDS,
  BANK_FOCUS_IDS,
  BANK_HOME_EQUIPMENT_IDS,
  BANK_LEVEL_IDS,
  BANK_LOCATION_IDS,
  BANK_SUBCATEGORY_IDS,
  TEMPLATE_SCOPE_IDS,
  TEMPLATE_STATUS_IDS,
} from '../workoutBank/workoutBank.constants';

/** A nutrition template's content — the same meal subschema as NutritionPlan, no trainee data. */
export interface TemplateNutritionFields {
  targetKcal?: number | null;
  meals: MealFields[];
  tips: TipFields[];
}

export interface TemplateBankCircuit {
  kind: 'interval' | 'amrap' | 'warmup';
  label?: string;
  rounds?: number;
  workSec?: number;
  restSec?: number;
  blocks?: number;
  blockSec?: number;
  restBetweenBlocksSec?: number;
  totalMin?: number;
}

/** A workout template's place in the workout bank (Dec 29). */
export interface TemplateBankFields {
  kicker?: string;
  location: (typeof BANK_LOCATION_IDS)[number];
  homeEquipment?: (typeof BANK_HOME_EQUIPMENT_IDS)[number];
  subcategory: (typeof BANK_SUBCATEGORY_IDS)[number];
  focus: (typeof BANK_FOCUS_IDS)[number][];
  level: (typeof BANK_LEVEL_IDS)[number];
  equipment: (typeof BANK_EQUIPMENT_IDS)[number][];
  durationMin?: number;
  circuit?: TemplateBankCircuit;
  source?: unknown;
  review?: unknown;
}

export interface TemplateDocument {
  /** Missing on a system (Sistem) bank workout. */
  coachId?: Types.ObjectId;
  scope: (typeof TEMPLATE_SCOPE_IDS)[number];
  status: (typeof TEMPLATE_STATUS_IDS)[number];
  bank?: TemplateBankFields;
  bankKey?: string;
  type: TemplateType;
  name: string;
  description?: string;
  workouts: (PlanWorkoutFields & { _id: Types.ObjectId })[];
  /** type 'nutrition_plan' only (Phase 13a). */
  nutrition?: TemplateNutritionFields | null;
  /** Set by seed:nutrition so re-running it never duplicates a template. */
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}
