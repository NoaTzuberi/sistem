import { CoachProfile } from '../coachProfiles/coachProfile.model';
import { User } from '../users/user.model';

/**
 * Names that must never reach the AI provider: hers, her coach's account name and display name. Read only to
 * remove them from her free text (ai/aiPrivacy.ts sanitizeFreeText) — never sent themselves.
 */
export async function loadKnownNames(traineeId: string, coachId: string): Promise<string[]> {
  const [users, profile] = await Promise.all([
    User.find({ _id: { $in: [traineeId, coachId] } }).select('name').lean(),
    CoachProfile.findOne({ userId: coachId }).select('displayName').lean(),
  ]);
  return [...users.map((user) => user.name), profile?.displayName].filter((name): name is string => Boolean(name?.trim()));
}
