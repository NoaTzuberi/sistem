import { Schema, model } from 'mongoose';
import type { ActivityDocument } from './activity.types';
import { ACTIVITY_TYPE_IDS } from './activity.constants';

// Her own activity (owner, 2026-12-22): a one-off (schedule.date) or a weekly series (weekdays from startDate,
// optional endDate). A series is never rewritten into the past: "from now on" ends it and starts a new one, a day's
// change or removal is an exception, a pause is a date range. Trainee-owned (no coachingId): every coach with a live
// coaching reads it.

const detailsFields = {
  type: { type: String, enum: ACTIVITY_TYPE_IDS, required: true },
  customType: { type: String, trim: true, default: null },
  title: { type: String, trim: true, default: null },
  place: { type: String, trim: true, default: null },
  time: { type: String, default: null },
  durationMin: { type: Number, min: 1, default: null },
  note: { type: String, trim: true, default: null },
};

const changesSchema = new Schema(
  {
    type: { type: String, enum: ACTIVITY_TYPE_IDS },
    customType: { type: String, trim: true },
    title: { type: String, trim: true },
    place: { type: String, trim: true },
    time: { type: String },
    durationMin: { type: Number, min: 1 },
    note: { type: String, trim: true },
  },
  { _id: false },
);

const activitySchema = new Schema<ActivityDocument>(
  {
    traineeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ...detailsFields,
    schedule: {
      kind: { type: String, enum: ['once', 'weekly'], required: true },
      date: { type: String, default: null },
      weekdays: { type: [Number], default: undefined },
      startDate: { type: String, default: null },
      endDate: { type: String, default: null },
    },
    pauses: {
      type: [new Schema({ from: { type: String, required: true }, to: { type: String, default: null } }, { _id: false })],
      default: [],
    },
    exceptions: {
      type: [
        new Schema(
          {
            date: { type: String, required: true },
            kind: { type: String, enum: ['edit', 'skip'], required: true },
            changes: { type: changesSchema, default: null },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    done: {
      type: [new Schema({ date: { type: String, required: true }, at: { type: Date, required: true } }, { _id: false })],
      default: [],
    },
  },
  { timestamps: true },
);

activitySchema.index({ traineeId: 1, createdAt: -1 });

export const Activity = model<ActivityDocument>('Activity', activitySchema);
