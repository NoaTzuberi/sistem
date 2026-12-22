import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { AuthUser, Language } from '@sistem/types';

interface AuthResponse {
  token: string;
  user: AuthUser;
  /** Set when the sign-up's invite code could not be used (the account is made anyway). */
  inviteError?: ServerMessage;
  /** "Remember me" only. */
  refreshToken?: string;
}
import { User, UserDocument, hasRole, isOnboardingCompleted, primaryRole } from '../users/user.model';
import { config } from '../../config/env';
import { publicLink } from '../../config/publicUrls';
import { sendDashboardResetEmail, sendPasswordResetEmail } from './email.service';
import { getAppState } from '../users/appState.service';
import { hasAppModeChoice, resolveAppMode } from '../users/appMode';
import { isValidTimezone } from '../users/timezone';
import { DEFAULT_TIMEZONE, REST_DEFAULT_SEC } from '../users/users.constants';
import { toPublicAvatar } from '../users/avatar';
import { resolveLanguage, resolveUnits } from '../users/units';
import { LocalizedError } from '../../i18n';
import type { ServerMessage } from '../../i18n';
import { extractInviteCode, redeemInvite } from '../invites/invite.service';
import { issueRefreshToken, revokeAllRefreshTokens, revokeRefreshToken, rotateRefreshToken } from './refreshToken.service';

export const SALT_ROUNDS = 12;
const TOKEN_EXPIRY = '7d';
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

export class EmailAlreadyInUseError extends LocalizedError {}
export class InvalidCredentialsError extends LocalizedError {}
export class UserNotFoundError extends LocalizedError {}
export class InvalidResetTokenError extends LocalizedError {}
export class SetPasswordTokenError extends LocalizedError {}

/** Which front end asked for the reset link. Only the coach dashboard sends one; none = the trainee app. */
export type PasswordResetApp = 'dashboard';

/** `sv` = the account's session version: requireAuth refuses a token whose version is older. */
function signToken(userId: string, sessionVersion = 0): string {
  return jwt.sign({ sub: userId, sv: sessionVersion }, config.jwtSecret, { expiresIn: TOKEN_EXPIRY });
}

/** Coach and admin accounts get the dashboard reset flow (a dashboard link). */
export function isStaffAccount(user: Pick<UserDocument, 'roles'>): boolean {
  return hasRole(user, 'coach') || hasRole(user, 'admin');
}

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function toPublicUser(user: UserDocument & { _id: unknown }): Promise<AuthUser> {
  const id = String(user._id);
  const { appState, coachingStatus } = await getAppState(id, user);
  return {
    id,
    name: user.name,
    email: user.email,
    roles: [...user.roles],
    role: primaryRole(user),
    appState,
    coachingStatus,
    onboardingStatus: user.onboardingStatus,
    onboardingCompleted: isOnboardingCompleted(user),
    onboardingCompletedAt: user.onboardingCompletedAt ? user.onboardingCompletedAt.toISOString() : null,
    timezone: user.timezone,
    units: resolveUnits(user.preferences),
    language: resolveLanguage(user.preferences),
    avatar: toPublicAvatar(user.avatar),
    phone: user.phone ?? null,
    appMode: resolveAppMode(user.roles, user.preferences?.appMode),
    canSwitchAppMode: hasAppModeChoice(user.roles),
    restDefaultSec: user.preferences?.restDefaultSec ?? REST_DEFAULT_SEC,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Public sign-up — always a trainee (a role from the request never reaches the model) and never
 * linked to a coach by itself: only an invite code does that. A code that can't be used doesn't
 * block the sign-up (she can enter one later on the "no coach yet" screen); its message comes back.
 */
export async function registerUser(
  name: string,
  email: string,
  password: string,
  timezone?: string,
  language?: Language,
  inviteCode?: string,
  remember = false,
): Promise<AuthResponse> {
  const existingUser = await User.findOne({ email });
  // The ADMIN_EMAIL account gets the admin role at server start (accountsMigration), and sign-up
  // emails are not verified: whoever registered it first would become admin. Only `create:admin`
  // makes that account; here it answers like a taken address.
  const isAdminEmail = Boolean(config.adminEmail) && email.trim().toLowerCase() === config.adminEmail;
  if (existingUser || isAdminEmail) {
    throw new EmailAlreadyInUseError('email_taken');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // Only these fields — a role from the request body must never reach the model.
  const user = await User.create({
    name,
    email,
    passwordHash,
    // The device zone is a hint: an unknown value must not block sign-up.
    timezone: isValidTimezone(timezone) ? timezone : DEFAULT_TIMEZONE,
    // The language she signed up in (validated); unset = Hebrew.
    ...(language ? { preferences: { language } } : {}),
  });

  let inviteError: ServerMessage | undefined;
  if (inviteCode) {
    try {
      await redeemInvite(String(user._id), extractInviteCode(inviteCode));
    } catch (error) {
      if (!(error instanceof LocalizedError)) throw error;
      inviteError = error.serverMessage;
    }
  }

  return {
    token: signToken(String(user._id)),
    user: await toPublicUser(user),
    ...(remember ? { refreshToken: await issueRefreshToken(user._id, 0) } : {}),
    ...(inviteError ? { inviteError } : {}),
  };
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new UserNotFoundError('user_not_found');
  }
  return await toPublicUser(user);
}

export async function loginUser(email: string, password: string, remember = false): Promise<AuthResponse> {
  const user = await User.findOne({ email });
  // No password yet (an admin-created coach before her set-password link): same answer as a wrong one.
  if (!user?.passwordHash) {
    throw new InvalidCredentialsError('invalid_credentials');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new InvalidCredentialsError('invalid_credentials');
  }

  const sessionVersion = user.sessionVersion ?? 0;
  return {
    token: signToken(String(user._id), sessionVersion),
    user: await toPublicUser(user),
    ...(remember ? { refreshToken: await issueRefreshToken(user._id, sessionVersion) } : {}),
  };
}

/**
 * "Remember me": trades a refresh token for a fresh session and the NEXT refresh token (the one sent is
 * used up). Null when it is unknown, expired, logged out or from before a password reset.
 */
export async function refreshSession(refreshToken: string): Promise<{ token: string; refreshToken: string; user: AuthUser } | null> {
  const rotated = await rotateRefreshToken(refreshToken, async (userId) => {
    const holder = await User.findById(userId).select('sessionVersion').lean();
    return holder ? (holder.sessionVersion ?? 0) : null;
  });
  if (!rotated) return null;
  const user = await User.findById(rotated.userId);
  if (!user) return null;
  return { token: signToken(rotated.userId, user.sessionVersion ?? 0), refreshToken: rotated.token, user: await toPublicUser(user) };
}

/** Logout on this device: its refresh token stops working. */
export async function logoutSession(refreshToken: string): Promise<void> {
  await revokeRefreshToken(refreshToken);
}

export async function requestPasswordReset(email: string, app?: PasswordResetApp): Promise<void> {
  const user = await User.findOne({ email });
  if (!user) {
    // Never reveal whether an email is registered — resolve silently either way.
    return;
  }

  if (app === 'dashboard' && isStaffAccount(user)) {
    const { url } = await issuePasswordResetLink(String(user._id));
    // Not awaited: the answer takes the same time whether or not the account exists.
    void deliverDashboardResetLink(user.email, url, resolveLanguage(user.preferences));
    return;
  }

  const { url: resetUrl } = await issueAppResetLink(String(user._id));
  // Not awaited, like the dashboard link: the answer takes the same time whether or not the account exists.
  void deliverAppResetLink(user.email, resetUrl, resolveLanguage(user.preferences));
}

/** The trainee app's email, or — DEV ONLY, when no email went out — the local console. Never logs in production / tests. */
async function deliverAppResetLink(to: string, url: string, language: Language): Promise<void> {
  let sent = false;
  try {
    sent = await sendPasswordResetEmail(to, url, language);
  } catch {
    console.error('Failed to send the password reset email.');
  }
  if (!sent && config.nodeEnv === 'development') {
    console.info(`[dev only] App password reset link for ${to}: ${url}`);
  }
}

/** The email, or — DEV ONLY, when no email went out — the local console. Never logs in production / tests. */
async function deliverDashboardResetLink(to: string, url: string, language: Language): Promise<void> {
  let sent = false;
  try {
    sent = await sendDashboardResetEmail(to, url, language);
  } catch {
    console.error('Failed to send the dashboard password reset email.');
  }
  if (!sent && config.nodeEnv === 'development') {
    console.info(`[dev only] Dashboard password reset link for ${to}: ${url}`);
  }
}

/**
 * A dashboard reset link (coach / admin): 60 minutes, single use, only the token's hash is stored.
 * Shares the token fields with the set-password link, so a new link of either kind cancels the older one.
 */
export async function issuePasswordResetLink(userId: string, now: Date = new Date()): Promise<{ url: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_EXPIRY_MS);
  await User.updateOne({ _id: userId }, { $set: { passwordResetTokenHash: hashResetToken(rawToken), passwordResetExpires: expiresAt } });
  return { url: publicLink(config.dashboardUrl, `/reset-password?token=${rawToken}`), expiresAt };
}

/** The trainee app's reset link (CLIENT_URL): same token fields and rules as the dashboard link. */
async function issueAppResetLink(userId: string, now: Date = new Date()): Promise<{ url: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_EXPIRY_MS);
  await User.updateOne({ _id: userId }, { $set: { passwordResetTokenHash: hashResetToken(rawToken), passwordResetExpires: expiresAt } });
  return { url: publicLink(config.clientUrl, `/reset-password?token=${rawToken}`), expiresAt };
}

/**
 * The admin's reset link for any account: the dashboard link for coach / admin accounts, else the app
 * link. Issuing it cancels any older reset / set-password link of hers.
 */
export async function issueResetLinkFor(
  user: Pick<UserDocument, 'roles'> & { _id: unknown },
): Promise<{ app: 'app' | 'dashboard'; url: string; expiresAt: Date }> {
  const id = String(user._id);
  if (isStaffAccount(user)) return { app: 'dashboard', ...(await issuePasswordResetLink(id)) };
  return { app: 'app', ...(await issueAppResetLink(id)) };
}

/** Lets the reset screen say "this link no longer works" before she types a password. */
export async function isResetTokenLive(token: string): Promise<boolean> {
  return Boolean(await User.exists({ passwordResetTokenHash: hashResetToken(token), passwordResetExpires: { $gt: new Date() } }));
}

/**
 * Uses a reset / set-password token: sets the password and burns the token in ONE conditional update,
 * so the same link can never work twice. Every account also gets a new session version, which signs
 * out every older session on every device; the caller signs her in fresh.
 */
async function consumeResetToken(token: string, password: string) {
  const live = { passwordResetTokenHash: hashResetToken(token), passwordResetExpires: { $gt: new Date() } };
  const holder = await User.findOne(live).select('_id');
  if (!holder) return null;
  // A new password ends every remembered device too (requireAuth already refuses their old tokens).
  await revokeAllRefreshTokens(holder._id);
  return User.findOneAndUpdate(
    { _id: holder._id, ...live },
    {
      $set: { passwordHash: await bcrypt.hash(password, SALT_ROUNDS) },
      $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 },
      $inc: { sessionVersion: 1 },
    },
    { returnDocument: 'after' },
  );
}

/** Her own reset (emailed link): every other session ends; this device gets a fresh one. */
export async function resetPassword(token: string, newPassword: string): Promise<AuthResponse> {
  const user = await consumeResetToken(token, newPassword);
  if (!user) throw new InvalidResetTokenError('reset_token_invalid');
  return { token: signToken(String(user._id), user.sessionVersion ?? 0), user: await toPublicUser(user) };
}

/**
 * A one-time "set password" link for an account the admin created (no password yet), or a fresh one
 * for a coach who lost hers. Single use: the token is stored hashed and cleared when used; a new link
 * replaces the old one.
 */
export async function issueSetPasswordLink(userId: string, ttlMs: number, now: Date = new Date()): Promise<{ url: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(now.getTime() + ttlMs);
  await User.updateOne({ _id: userId }, { $set: { passwordResetTokenHash: hashResetToken(rawToken), passwordResetExpires: expiresAt } });
  return { url: publicLink(config.dashboardUrl, `/set-password?token=${rawToken}`), expiresAt };
}

/** Uses the link: sets the password, burns the token, and signs her in. */
export async function setPasswordWithToken(token: string, password: string): Promise<AuthResponse> {
  const user = await consumeResetToken(token, password);
  if (!user) throw new SetPasswordTokenError('set_password_token_invalid');
  return { token: signToken(String(user._id), user.sessionVersion ?? 0), user: await toPublicUser(user) };
}
