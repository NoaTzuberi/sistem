import type { Types } from 'mongoose';
import type { ActivityTypeId, Weekday } from '@sistem/types';

export interface ActivityDetailsFields {
  type: ActivityTypeId;
  customType?: string | null;
  title?: string | null;
  place?: string | null;
  time?: string | null;
  durationMin?: number | null;
  note?: string | null;
}

/** One day of a weekly series changed or removed on its own. */
export interface ActivityExceptionFields {
  date: string;
  kind: 'edit' | 'skip';
  /** edit: the fields that differ that day (missing = the series' value). */
  changes?: Partial<ActivityDetailsFields> | null;
}

export interface ActivityPauseFields {
  from: string;
  /** null = still paused. Inclusive last paused day. */
  to?: string | null;
}

export interface ActivityDoneFields {
  date: string;
  at: Date;
}

export interface ActivityDocument extends ActivityDetailsFields {
  _id: Types.ObjectId;
  traineeId: Types.ObjectId;
  schedule: {
    kind: 'once' | 'weekly';
    /** once */
    date?: string | null;
    /** weekly */
    weekdays?: Weekday[];
    startDate?: string | null;
    endDate?: string | null;
  };
  pauses: ActivityPauseFields[];
  exceptions: ActivityExceptionFields[];
  done: ActivityDoneFields[];
  createdAt: Date;
  updatedAt: Date;
}
