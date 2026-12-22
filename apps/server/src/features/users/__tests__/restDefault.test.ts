import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { connectTestDatabase, disconnectTestDatabase, clearTestDatabase } from '../../exercises/__tests__/testDb';
import { startApiTestClient, createTestUser } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';

// Dec 22: her default rest between sets (used when the coach set none) — 45 s until she changes it in Settings.

let api: ApiTestClient;

describe('default rest (Settings)', () => {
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
  });

  it('starts at 45 s, saves 15 s steps on the server, null goes back to 45 s', async () => {
    const trainee = await createTestUser('noa@example.com');
    expect((await api.request('GET', '/auth/me', { token: trainee.token })).body.user.restDefaultSec).toBe(45);

    const saved = await api.request('PATCH', '/users/preferences', { token: trainee.token, body: { restDefaultSec: 75 } });
    expect(saved.status).toBe(200);
    expect(saved.body.user.restDefaultSec).toBe(75);
    // Another device sees it.
    expect((await api.request('GET', '/auth/me', { token: trainee.token })).body.user.restDefaultSec).toBe(75);

    const reset = await api.request('PATCH', '/users/preferences', { token: trainee.token, body: { restDefaultSec: null } });
    expect(reset.body.user.restDefaultSec).toBe(45);
  });

  it('refuses values outside 15 s – 5 min or off the 15 s step', async () => {
    const trainee = await createTestUser('noa@example.com');
    for (const bad of [0, 10, 20, 301, 315, 60.5, '60']) {
      const answer = await api.request('PATCH', '/users/preferences', { token: trainee.token, body: { restDefaultSec: bad } });
      expect(answer.status).toBe(400);
    }
    expect((await api.request('PATCH', '/users/preferences', { token: trainee.token, body: { restDefaultSec: 300 } })).status).toBe(200);
  });
});
