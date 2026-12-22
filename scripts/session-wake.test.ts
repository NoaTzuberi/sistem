import { afterEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { AuthUser, RefreshResponse } from '../packages/types/src';
import { createApiClient } from '../packages/api-client/src/createApiClient';
import { ServerAsleepError, WAKE_RETRY, isServerWaking, retryWhileWaking } from '../packages/api-client/src/wakeRetry';
import { resetSessionRestoreForTests, restoreStoredSession } from '../packages/api-client/src/sessionRestore';
import type { SessionRestoreDeps } from '../packages/api-client/src/sessionRestore';

// Dec 22: a sleeping Render server (no answer / 502 / 503) must never sign her out. Only the API's 401 does.

function httpError(status: number | null, config = { headers: new AxiosHeaders(), url: '/auth/me' } as InternalAxiosRequestConfig, data: unknown = {}): AxiosError {
  if (status === null) return new AxiosError('Network Error', 'ERR_NETWORK', config);
  const response = { status, data, headers: {}, config, statusText: '' } as AxiosResponse;
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', config, undefined, response);
}

/** A fake clock: sleep moves time forward instantly. */
function fakeTime() {
  let now = 0;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => now,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      now += ms;
    },
  };
}

const USER = { id: 'u1', name: 'Maya' } as AuthUser;

function deps(overrides: Partial<SessionRestoreDeps> = {}) {
  const store = { token: 'access' as string | null, refresh: 'refresh-1' as string | null };
  const base: SessionRestoreDeps = {
    getToken: () => store.token,
    getRefreshToken: () => store.refresh,
    saveSession: (token, refreshToken) => {
      store.token = token;
      store.refresh = refreshToken ?? null;
    },
    clearToken: () => {
      store.token = null;
      store.refresh = null;
    },
    refreshSession: vi.fn(async (): Promise<RefreshResponse> => ({ token: 'access-2', refreshToken: 'refresh-2', user: USER }) as RefreshResponse),
    fetchCurrentUser: vi.fn(async () => USER),
  };
  return { store, deps: { ...base, ...overrides } };
}

afterEach(() => resetSessionRestoreForTests());

describe('isServerWaking', () => {
  it('retries no answer, 5xx, 408 and 429 — never a 401 or another 4xx', () => {
    for (const status of [null, 500, 502, 503, 504, 408, 429]) expect(isServerWaking(httpError(status))).toBe(true);
    for (const status of [400, 401, 403, 404]) expect(isServerWaking(httpError(status))).toBe(false);
    expect(isServerWaking(new Error('not axios'))).toBe(false);
  });
});

describe('retryWhileWaking', () => {
  it('backs off 1, 2, 4, 8, 8 … seconds and succeeds once the server answers', async () => {
    const time = fakeTime();
    const onWaking = vi.fn();
    let calls = 0;
    const result = await retryWhileWaking(
      async () => {
        calls += 1;
        if (calls < 6) throw httpError(calls % 2 ? 502 : null);
        return 'ok';
      },
      { ...time, onWaking },
    );
    expect(result).toBe('ok');
    expect(time.sleeps).toEqual([1_000, 2_000, 4_000, 8_000, 8_000]);
    expect(onWaking).toHaveBeenCalledTimes(1);
  });

  it('gives up after the budget (~60 s) with ServerAsleepError', async () => {
    const time = fakeTime();
    await expect(retryWhileWaking(async () => Promise.reject(httpError(503)), time)).rejects.toBeInstanceOf(ServerAsleepError);
    expect(time.sleeps.reduce((sum, ms) => sum + ms, 0)).toBe(WAKE_RETRY.budgetMs);
  });

  it('does not retry a 401', async () => {
    const time = fakeTime();
    const attempt = vi.fn(async () => Promise.reject(httpError(401)));
    await expect(retryWhileWaking(attempt, time)).rejects.toMatchObject({ response: { status: 401 } });
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});

describe('restoreStoredSession', () => {
  it('keeps the session while the server wakes, then signs her in with the refreshed one', async () => {
    const refreshSession = vi
      .fn()
      .mockRejectedValueOnce(httpError(null))
      .mockRejectedValueOnce(httpError(502))
      .mockResolvedValueOnce({ token: 'access-2', refreshToken: 'refresh-2', user: USER });
    const { store, deps: d } = deps({ refreshSession });
    const result = await restoreStoredSession(d, fakeTime());
    expect(result).toEqual({ kind: 'signed_in', user: USER });
    expect(refreshSession).toHaveBeenCalledTimes(3);
    expect(store).toEqual({ token: 'access-2', refresh: 'refresh-2' });
  });

  it('is "asleep" after the budget — and the stored session is still there', async () => {
    const { store, deps: d } = deps({ refreshSession: vi.fn(async () => Promise.reject(httpError(503))) });
    expect(await restoreStoredSession(d, fakeTime())).toEqual({ kind: 'asleep' });
    expect(store).toEqual({ token: 'access', refresh: 'refresh-1' });
  });

  it('clears the session only on a 401 (a revoked refresh token)', async () => {
    const { store, deps: d } = deps({ refreshSession: vi.fn(async () => Promise.reject(httpError(401))) });
    expect(await restoreStoredSession(d, fakeTime())).toEqual({ kind: 'rejected' });
    expect(store).toEqual({ token: null, refresh: null });
  });

  it('without "remember me": retries /auth/me the same way', async () => {
    const fetchCurrentUser = vi.fn().mockRejectedValueOnce(httpError(504)).mockResolvedValueOnce(USER);
    const { store, deps: d } = deps({ fetchCurrentUser });
    store.refresh = null;
    expect(await restoreStoredSession(d, fakeTime())).toEqual({ kind: 'signed_in', user: USER });
    expect(fetchCurrentUser).toHaveBeenCalledTimes(2);
  });

  it('two restores at once share ONE refresh (the token is single use)', async () => {
    const { deps: d } = deps();
    const [a, b] = await Promise.all([restoreStoredSession(d, fakeTime()), restoreStoredSession(d, fakeTime())]);
    expect(a).toEqual(b);
    expect(d.refreshSession).toHaveBeenCalledTimes(1);
  });

  it('nothing stored → the sign-in screen, no request', async () => {
    const { store, deps: d } = deps();
    store.token = null;
    store.refresh = null;
    expect(await restoreStoredSession(d, fakeTime())).toEqual({ kind: 'none' });
    expect(d.refreshSession).not.toHaveBeenCalled();
  });
});

describe('createApiClient 401 → refresh', () => {
  function clientWith(refreshAnswer: number | null) {
    const onUnauthorized = vi.fn();
    const client = createApiClient({
      baseURL: 'http://api.test',
      getToken: () => 'expired',
      getRefreshToken: () => 'refresh-1',
      onUnauthorized,
    });
    client.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') throw httpError(refreshAnswer, config);
      throw httpError(401, config);
    };
    return { client, onUnauthorized };
  }

  it('keeps the session when the refresh gets no answer / a 5xx (server asleep)', async () => {
    for (const status of [null, 502]) {
      const { client, onUnauthorized } = clientWith(status);
      await expect(client.get('/plans/week')).rejects.toBeTruthy();
      expect(onUnauthorized).not.toHaveBeenCalled();
    }
  });

  it('signs out when the server refuses the refresh token (401)', async () => {
    const { client, onUnauthorized } = clientWith(401);
    await expect(client.get('/plans/week')).rejects.toBeTruthy();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
