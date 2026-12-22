import crypto from 'crypto';
import type { Types } from 'mongoose';
import { RefreshToken } from './refreshToken.model';

/** "Remember me" lasts this long after the LAST use: every refresh starts the window again. */
export const REFRESH_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** A new random token for this device; only its hash is saved. */
export async function issueRefreshToken(userId: string | Types.ObjectId, sessionVersion: number, now: Date = new Date()): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  await RefreshToken.create({
    userId,
    tokenHash: hashToken(token),
    sessionVersion,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
    lastUsedAt: now,
  });
  return token;
}

/**
 * Uses a token ONCE: the row is swapped for a new token in one conditional update (rotation), so a
 * copied old token stops working as soon as the device refreshes. Answers the user id + the new token,
 * or null when the token is unknown, expired or from before a password reset.
 */
export async function rotateRefreshToken(
  token: string,
  currentVersionOf: (userId: string) => Promise<number | null>,
  now: Date = new Date(),
): Promise<{ userId: string; token: string } | null> {
  const row = await RefreshToken.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: now } }).lean();
  if (!row) return null;

  const version = await currentVersionOf(String(row.userId));
  if (version === null || version !== row.sessionVersion) {
    await RefreshToken.deleteOne({ _id: row._id });
    return null;
  }

  const next = crypto.randomBytes(32).toString('base64url');
  const updated = await RefreshToken.findOneAndUpdate(
    { _id: row._id, tokenHash: row.tokenHash },
    { $set: { tokenHash: hashToken(next), lastUsedAt: now, expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS) } },
  );
  // Another request used it a moment ago: that one won.
  if (!updated) return null;
  return { userId: String(row.userId), token: next };
}

/** Logout on this device. Unknown tokens are fine (already gone). */
export async function revokeRefreshToken(token: string): Promise<void> {
  await RefreshToken.deleteOne({ tokenHash: hashToken(token) });
}

/** Password reset / set-password / account deletion: every remembered device of hers ends. */
export async function revokeAllRefreshTokens(userId: string | Types.ObjectId): Promise<void> {
  await RefreshToken.deleteMany({ userId });
}
