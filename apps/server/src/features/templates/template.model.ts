import { Schema, model } from 'mongoose';
import { planWorkoutSchema } from '../plans/planWorkout.schema';
import { nutritionMealSchema, nutritionTipSchema } from '../nutrition/nutritionMeal.schema';
import { TEMPLATE_TYPE_IDS } from './template.constants';
import {
  BANK_CIRCUIT_KIND_IDS,
  BANK_EQUIPMENT_IDS,
  BANK_FOCUS_IDS,
  BANK_HOME_EQUIPMENT_IDS,
  BANK_LEVEL_IDS,
  BANK_LOCATION_IDS,
  BANK_SUBCATEGORY_IDS,
  TEMPLATE_SCOPE_IDS,
  TEMPLATE_STATUS_IDS,
} from '../workoutBank/workoutBank.constants';
import type { TemplateBankFields, TemplateDocument, TemplateNutritionFields } from './template.types';

const templateNutritionSchema = new Schema<TemplateNutritionFields>(
  {
    targetKcal: { type: Number, min: 0, default: null },
    meals: { type: [nutritionMealSchema], default: [] },
    tips: { type: [nutritionTipSchema], default: [] },
  },
  { _id: false },
);

// Workout bank (Dec 29): how a workout template is found and shown. Stored as written; the
// workout itself is the same subschema as a plan workout, so it copies into a plan as-is.
const templateBankSchema = new Schema<TemplateBankFields>(
  {
    kicker: { type: String, trim: true },
    location: { type: String, enum: BANK_LOCATION_IDS, required: true },
    homeEquipment: { type: String, enum: BANK_HOME_EQUIPMENT_IDS, default: undefined },
    subcategory: { type: String, enum: BANK_SUBCATEGORY_IDS, required: true },
    focus: { type: [String], enum: BANK_FOCUS_IDS, default: [] },
    level: { type: String, enum: BANK_LEVEL_IDS, required: true, default: 'any' },
    equipment: { type: [String], enum: BANK_EQUIPMENT_IDS, default: [] },
    durationMin: { type: Number, min: 1 },
    circuit: {
      type: new Schema(
        {
          kind: { type: String, enum: BANK_CIRCUIT_KIND_IDS, required: true },
          label: { type: String, trim: true },
          rounds: Number,
          workSec: Number,
          restSec: Number,
          blocks: Number,
          blockSec: Number,
          restBetweenBlocksSec: Number,
          totalMin: Number,
        },
        { _id: false },
      ),
      default: undefined,
    },
    // Where an imported workout came from (file / sheet / rows) — admin only.
    source: { type: Schema.Types.Mixed, default: undefined },
    // Import choices to check (an unsure exercise match: the sheet's name → the chosen one → the others) — admin only.
    review: { type: Schema.Types.Mixed, default: undefined },
  },
  { _id: false },
);

// The coach's reusable workouts, plans and nutrition plans (PRD §6, §5.6). Typed content —
// the same workout subschema as Plan and the same meal subschema as NutritionPlan — so a
// template copies into a plan as-is.
const templateSchema = new Schema<TemplateDocument>(
  {
    // Missing only on a system (Sistem) bank workout.
    coachId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required(this: TemplateDocument) {
        return this.scope !== 'system';
      },
    },
    scope: { type: String, enum: TEMPLATE_SCOPE_IDS, required: true, default: 'coach' },
    // A system bank workout is hidden from coaches until the admin publishes it.
    status: { type: String, enum: TEMPLATE_STATUS_IDS, required: true, default: 'published' },
    type: { type: String, enum: TEMPLATE_TYPE_IDS, required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    workouts: { type: [planWorkoutSchema], default: [] },
    nutrition: { type: templateNutritionSchema, default: undefined },
    seedKey: { type: String, default: undefined },
    bank: { type: templateBankSchema, default: undefined },
    // The bank import's stable key (re-running adds only what is missing).
    bankKey: { type: String, default: undefined },
  },
  { timestamps: true },
);

// One rule per type: each type holds only its own content.
templateSchema.pre('validate', function checkTemplateShape() {
  if (this.type === 'workout' && this.workouts.length !== 1) {
    this.invalidate('workouts', 'A workout template holds exactly one workout.');
  }
  if (this.type === 'plan' && this.workouts.length === 0) {
    this.invalidate('workouts', 'A plan template needs at least one workout.');
  }
  if (this.bank && this.type !== 'workout') {
    this.invalidate('bank', 'Only a workout template is in the workout bank.');
  }
  if (this.scope === 'system' && !this.bank) {
    this.invalidate('bank', 'A system template is a workout bank workout.');
  }
  if (this.type !== 'nutrition_plan' && this.nutrition) {
    this.invalidate('nutrition', 'Only a nutrition template holds nutrition content.');
  }
  if (this.type === 'nutrition_plan') {
    if (this.workouts.length > 0) {
      this.invalidate('workouts', 'A nutrition template holds no workouts.');
    }
    if (!this.nutrition || this.nutrition.meals.length === 0) {
      this.invalidate('nutrition', 'A nutrition template needs at least one meal.');
    }
  }
});

templateSchema.index({ coachId: 1, type: 1, updatedAt: -1 });
templateSchema.index(
  { coachId: 1, seedKey: 1 },
  { unique: true, partialFilterExpression: { seedKey: { $type: 'string' } } },
);

templateSchema.index({ scope: 1, type: 1, status: 1 });
templateSchema.index({ bankKey: 1 }, { unique: true, partialFilterExpression: { bankKey: { $type: 'string' } } });

export const Template = model<TemplateDocument>('Template', templateSchema);
