import type { Types } from 'mongoose';
import type { BankSubcategory, CardioMetric, CardioSport, PerSide, PlanProgression, PlanStatus, RepsUnit, SetType, WorkoutKind } from '@sistem/types';
import type { CardioStepFields } from '../cardio/cardio.types';

// Units: weights kg, durations and rest seconds.
export interface PlanSetTargetFields {
  type: SetType;
  reps?: number;
  repsMax?: number;
  durationSec?: number;
  targetWeight?: number;
  restSec?: number;
}

export interface PlanExerciseFields {
  exerciseId: Types.ObjectId;
  sets: number;
  reps?: number;
  repsMax?: number;
  durationSec?: number;
  targetWeight?: number;
  restSec?: number;
  notes?: string;
  supersetGroup?: string;
  setTargets?: PlanSetTargetFields[];
  /** Run hands-free as work / rest intervals (timed sets only). */
  interval?: boolean;
  /** Phase 12b, coach-only: the slot of its workout's type. */
  slotId?: string;
  /** Coach-only: how it grows when its week is copied into the next weeks of a block. */
  progression?: PlanProgression;
  /** Workout bank: the coach's own name for it (her Hebrew wording); missing = the library name. */
  label?: string;
  /** Workout bank: a sets range "2–3" = setsMin 2 + sets 3 (the player plays `sets`). */
  setsMin?: number;
  /** Workout bank: the top of a rest / time range ("60–90″", "45–60 שנ'"); restSec / durationSec = the low end. */
  restMaxSec?: number;
  durationMaxSec?: number;
  repsUnit?: RepsUnit;
  perSide?: PerSide;
  /** Workout bank: her leftover cell text, verbatim ("(או 30 שניות)") — shown next to the target. */
  targetNote?: string;
  /** Coach-only: other exercises she can swap in with one tap. */
  alternatives?: PlanExerciseAlternativeFields[];
}

export interface PlanExerciseAlternativeFields {
  exerciseId: Types.ObjectId;
  label?: string;
}

export interface PlanWorkoutFields {
  title: string;
  dayOfWeek?: number;
  order: number;
  notes?: string;
  /** Phase 12b, coach-only: the workout type (slot template); missing = free workout. */
  workoutType?: string;
  hiddenSlotIds?: string[];
  /** Missing = strength. */
  kind?: WorkoutKind;
  /** A cardio workout's blocks (it has no exercises). */
  cardio?: PlanCardioFields;
  /** Coach-only: the bank workout it was copied from ("מבנק האימונים"), and its type (the tab's icon). */
  bankTemplateId?: Types.ObjectId;
  bankSubcategory?: BankSubcategory;
  exercises: (PlanExerciseFields & { _id: Types.ObjectId })[];
}

export interface PlanCardioFields {
  sport: CardioSport;
  metric: CardioMetric;
  steps: CardioStepFields[];
}

export interface PlanDocument {
  traineeId: Types.ObjectId;
  coachingId: Types.ObjectId;
  coachId: Types.ObjectId;
  weekStartDate: string;
  status: PlanStatus;
  publishedAt?: Date | null;
  liveUpdatedAt?: Date | null;
  notes?: string;
  introMessage?: string | null;
  introTip?: string | null;
  workouts: (PlanWorkoutFields & { _id: Types.ObjectId })[];
  aiRecommendationId?: Types.ObjectId | null;
  /** Phase 12b, coach-only. */
  splitId?: string | null;
  /** A week of a multi-week plan (null / missing = weekly). */
  blockId?: Types.ObjectId | null;
  blockWeek?: number | null;
  createdAt: Date;
  updatedAt: Date;
}
