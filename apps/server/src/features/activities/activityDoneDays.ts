import { Activity } from './activity.model';
import type { ActivityDocument } from './activity.types';
import { occursOn } from './activitySchedule';
import type { ActivityFacts } from './activitySchedule';

// Read by the achievements (the streak) — kept apart from activity.service, which runs the achievements after a done
// mark (no import cycle).

/** Every day she marked an activity done (and that day still exists), with when she marked it. */
export async function listDoneActivityDays(traineeId: string): Promise<{ date: string; at: Date }[]> {
  const docs = await Activity.find({ traineeId, 'done.0': { $exists: true } }).lean<ActivityDocument[]>();
  return docs.flatMap((doc) => {
    const facts: ActivityFacts = {
      id: String(doc._id),
      type: doc.type,
      schedule:
        doc.schedule.kind === 'once'
          ? { kind: 'once', date: doc.schedule.date! }
          : { kind: 'weekly', weekdays: [...(doc.schedule.weekdays ?? [])], startDate: doc.schedule.startDate!, endDate: doc.schedule.endDate ?? null },
      pauses: doc.pauses ?? [],
      exceptions: doc.exceptions ?? [],
      done: doc.done ?? [],
    };
    return facts.done.filter((mark) => occursOn(facts, mark.date)).map((mark) => ({ date: mark.date, at: mark.at }));
  });
}
