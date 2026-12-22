import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import { connectTestDatabase, disconnectTestDatabase, clearTestDatabase } from '../../exercises/__tests__/testDb';
import { startApiTestClient } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';
import { User } from '../../users/user.model';
import { RefreshToken } from '../refreshToken.model';
import { REFRESH_TOKEN_TTL_MS } from '../refreshToken.service';
import { issuePasswordResetLink } from '../auth.service';

// "Remember me" (Dec 22): login with remember → a refresh token; /auth/refresh rotates it (90 days from the
// last use); logout and a password reset end it; only its hash is stored.

const EMAIL = 'remember@example.com';
const PASSWORD = 'remember-me-1234';
let api: ApiTestClient;

async function login(remember?: boolean) {
  return api.request('POST', '/auth/login', { body: { email: EMAIL, password: PASSWORD, ...(remember === undefined ? {} : { remember }) } });
}

describe('remember me (refresh tokens)', () => {
  beforeAll(async () => {
    await connectTestDatabase();
    api = await startApiTestClient();
  });

  afterAll(async () => {
    await api.close();
    await disconnectTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    await User.create({ name: 'Remember', email: EMAIL, passwordHash: await bcrypt.hash(PASSWORD, 4), roles: ['trainee'] });
  });

  it('gives a refresh token only when she asks to be remembered, and stores only its hash', async () => {
    const plain = await login();
    expect(plain.status).toBe(200);
    expect(plain.body.refreshToken).toBeUndefined();

    const remembered = await login(true);
    expect(remembered.status).toBe(200);
    expect(typeof remembered.body.refreshToken).toBe('string');
    const rows = await RefreshToken.find().lean();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(remembered.body.refreshToken);
    expect(rows[0].expiresAt.getTime() - Date.now()).toBeGreaterThan(REFRESH_TOKEN_TTL_MS - 60_000);
  });

  it('refreshes into a working session and rotates the token (the old one is used up)', async () => {
    const { body } = await login(true);
    const refreshed = await api.request('POST', '/auth/refresh', { body: { refreshToken: body.refreshToken } });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.user.email).toBe(EMAIL);
    expect(refreshed.body.refreshToken).not.toBe(body.refreshToken);

    const me = await api.request('GET', '/auth/me', { token: refreshed.body.token });
    expect(me.status).toBe(200);

    const reused = await api.request('POST', '/auth/refresh', { body: { refreshToken: body.refreshToken } });
    expect(reused.status).toBe(401);
    expect(reused.body.code).toBe('session_expired');
  });

  it('logout ends the remembered session', async () => {
    const { body } = await login(true);
    const out = await api.request('POST', '/auth/logout', { body: { refreshToken: body.refreshToken } });
    expect(out.status).toBe(204);
    const after = await api.request('POST', '/auth/refresh', { body: { refreshToken: body.refreshToken } });
    expect(after.status).toBe(401);
  });

  it('a password reset ends every remembered device', async () => {
    const { body } = await login(true);
    const user = await User.findOne({ email: EMAIL });
    const { url } = await issuePasswordResetLink(String(user!._id));
    const token = new URL(url).searchParams.get('token');
    const reset = await api.request('POST', '/auth/reset-password', { body: { token, password: 'another-password-1', confirmPassword: 'another-password-1' } });
    expect(reset.status).toBe(200);

    const after = await api.request('POST', '/auth/refresh', { body: { refreshToken: body.refreshToken } });
    expect(after.status).toBe(401);
    expect(await RefreshToken.countDocuments()).toBe(0);
  });

  it('refuses an expired or missing token', async () => {
    const { body } = await login(true);
    await RefreshToken.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await api.request('POST', '/auth/refresh', { body: { refreshToken: body.refreshToken } })).status).toBe(401);
    expect((await api.request('POST', '/auth/refresh', { body: {} })).status).toBe(401);
  });

  it('sign-up with remember: true is remembered too', async () => {
    const res = await api.request('POST', '/auth/register', { body: { name: 'New', email: 'new@example.com', password: 'new-password-1', remember: true } });
    expect(res.status).toBe(201);
    expect(typeof res.body.refreshToken).toBe('string');
  });
});
