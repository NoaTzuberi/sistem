import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { config } from '../../../config/env';
import { AI_CONFIG } from '../ai.config';
import { aiClient } from '../ai.client';
import { AiProviderError } from '../ai.types';
import { generateGeminiJson, geminiTiming, thinkingConfigFor } from '../gemini.provider';

// Phase 12: the Gemini provider behind ai.client.ts — free-tier 429 backoff, the
// fallback model, declines and cut-off replies. fetch is faked; nothing leaves the test.

const REQUEST = { system: 'sys', messages: [{ role: 'user' as const, text: 'hi' }], schema: { type: 'object' } };

function ok(parts: { text: string; thought?: boolean }[], finishReason = 'STOP', modelVersion?: string) {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts }, finishReason }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 7 },
      modelVersion,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

function error(status: number, details: unknown[] = [], message = 'nope') {
  return new Response(JSON.stringify({ error: { code: status, message, details } }), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const perMinute = [
  { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] },
  { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '3s' },
];
const perDay = [
  { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
  { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '20s' },
];

let fetchMock: ReturnType<typeof vi.fn>;
let sleeps: number[];

function modelsCalled(): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url).match(/models\/([^:]+):/)?.[1] ?? '?');
}

describe('gemini provider', () => {
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    sleeps = [];
    vi.spyOn(geminiTiming, 'sleep').mockImplementation(async (ms: number) => {
      sleeps.push(ms);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends the schema as structured output and returns the reply without thought parts', async () => {
    fetchMock.mockResolvedValueOnce(ok([{ text: 'thinking…', thought: true }, { text: '{"a":1}' }], 'STOP', 'gemini-x-001'));

    const reply = await generateGeminiJson(REQUEST);

    expect(reply).toStrictEqual({
      text: '{"a":1}',
      model: 'gemini-x-001',
      finish: 'stop',
      usage: { inputTokens: 10, outputTokens: 5, thinkingTokens: 7 },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain(`/models/${AI_CONFIG.model}:generateContent`);
    const body = JSON.parse(init.body);
    expect(body.generationConfig).toMatchObject({ responseMimeType: 'application/json', responseJsonSchema: { type: 'object' } });
    expect(body.systemInstruction.parts[0].text).toBe('sys');
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'hi' }] }]);
    // The key travels in a header, never in the URL.
    expect(String(url)).not.toContain('key=');
  });

  it('waits the asked delay on a per-minute 429, then succeeds on the same model', async () => {
    fetchMock.mockResolvedValueOnce(error(429, perMinute)).mockResolvedValueOnce(ok([{ text: '{}' }]));

    await generateGeminiJson(REQUEST);

    expect(sleeps).toEqual([3000]);
    expect(modelsCalled()).toEqual([AI_CONFIG.model, AI_CONFIG.model]);
  });

  it('backs off exponentially on 503, then moves to the fallback model', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes(AI_CONFIG.model) ? error(503) : ok([{ text: '{}' }], 'STOP', 'fallback-001'),
    );

    const reply = await generateGeminiJson(REQUEST);

    expect(reply.model).toBe('fallback-001');
    expect(reply.fallbackReason).toContain(`${AI_CONFIG.model}: unavailable`);
    expect(modelsCalled()).toEqual([...Array(AI_CONFIG.maxProviderRetries + 1).fill(AI_CONFIG.model), AI_CONFIG.fallbackModel]);
    expect(sleeps).toHaveLength(AI_CONFIG.maxProviderRetries);
    expect(sleeps[1]).toBeGreaterThan(sleeps[0]);
  });

  it('does not wait out a daily quota: goes straight to the fallback model', async () => {
    fetchMock.mockResolvedValueOnce(error(429, perDay)).mockResolvedValueOnce(ok([{ text: '{}' }]));

    await generateGeminiJson(REQUEST);

    expect(sleeps).toEqual([]);
    expect(modelsCalled()).toEqual([AI_CONFIG.model, AI_CONFIG.fallbackModel]);
  });

  it('tries the fallback when the main model declines', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }), { status: 200 }))
      .mockResolvedValueOnce(ok([{ text: '{}' }]));

    await generateGeminiJson(REQUEST);
    expect(modelsCalled()).toEqual([AI_CONFIG.model, AI_CONFIG.fallbackModel]);
  });

  it('reports the last failure when both models fail', async () => {
    fetchMock.mockResolvedValueOnce(error(429, perDay)).mockResolvedValueOnce(error(429, perDay, 'daily quota used'));

    await expect(generateGeminiJson(REQUEST)).rejects.toMatchObject({
      code: 'quota_exhausted',
      message: `${AI_CONFIG.model}: 429: nope | ${AI_CONFIG.fallbackModel}: 429: daily quota used`,
      model: AI_CONFIG.fallbackModel,
    });
  });

  it('treats a 400 API_KEY_INVALID as a bad key: no retry, no fallback, sanitized message', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 400,
            status: 'INVALID_ARGUMENT',
            message: 'API key not valid. Please pass a valid API key. AIzaSyDUMMYDUMMYDUMMYDUMMYDUMMY12345',
            details: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'API_KEY_INVALID' }],
          },
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      ),
    );

    const failure = (await generateGeminiJson(REQUEST).catch((caught: AiProviderError) => caught)) as AiProviderError;
    expect(failure).toMatchObject({ code: 'auth' });
    expect(failure.message).toBe('400 INVALID_ARGUMENT: API key not valid. Please pass a valid API key. [key]');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const logged = warn.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(logged).toContain('400 INVALID_ARGUMENT');
    expect(logged).not.toContain('AIza');
  });

  it('logs Google\'s status + message (sanitized, ≤ 200 chars) on every failed model', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const long = `Invalid JSON payload. ${'x'.repeat(400)} contact admin@example.com`;
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 400, status: 'INVALID_ARGUMENT', message: long } }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const failure = (await generateGeminiJson(REQUEST).catch((caught: AiProviderError) => caught)) as AiProviderError;
    expect(failure.code).toBe('bad_request');
    const lines = warn.mock.calls.map((call) => String(call[0]));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(`[ai] ${AI_CONFIG.model} failed (bad_request): 400 INVALID_ARGUMENT: Invalid JSON payload.`);
    expect(lines.join('')).not.toContain('admin@example.com');
    // The request (prompt / schema) never reaches the log.
    expect(lines.join('')).not.toContain('sys');
  });

  it('sends thinkingLevel only to Gemini 3+ models and accepts "models/…" names', () => {
    expect(thinkingConfigFor('gemini-3.8-flash')).toEqual({ thinkingConfig: { thinkingLevel: AI_CONFIG.thinkingLevel } });
    expect(thinkingConfigFor('models/gemini-3.5-flash-lite')).toHaveProperty('thinkingConfig');
    expect(thinkingConfigFor('gemini-2.5-flash')).toEqual({});
  });

  it('never retries or falls back on a bad key', async () => {
    fetchMock.mockResolvedValue(error(403));

    await expect(generateGeminiJson(REQUEST)).rejects.toMatchObject({ code: 'auth' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns a cut-off reply as max_tokens (the pipeline retries it)', async () => {
    fetchMock.mockResolvedValueOnce(ok([{ text: '{"summ' }], 'MAX_TOKENS'));

    const reply = await generateGeminiJson(REQUEST);
    expect(reply.finish).toBe('max_tokens');
  });

  it('does not wait out a timeout twice on the same model: goes straight to the fallback model', async () => {
    fetchMock
      .mockRejectedValueOnce(new DOMException('The operation was aborted due to timeout', 'TimeoutError'))
      .mockResolvedValueOnce(ok([{ text: '{}' }]));

    const reply = await generateGeminiJson(REQUEST);
    expect(sleeps).toEqual([]);
    expect(modelsCalled()).toEqual([AI_CONFIG.model, AI_CONFIG.fallbackModel]);
    expect(reply.fallbackReason).toContain(`${AI_CONFIG.model}: timeout`);
  });

  it('retries network errors with backoff', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed')).mockResolvedValueOnce(ok([{ text: '{}' }]));

    await generateGeminiJson(REQUEST);
    expect(sleeps).toHaveLength(1);
  });

  it('ai.client refuses to call any model without a key', async () => {
    const saved = config.ai.geminiApiKey;
    config.ai.geminiApiKey = '';
    try {
      await expect(aiClient.generateJson(REQUEST)).rejects.toBeInstanceOf(AiProviderError);
      await expect(aiClient.generateJson(REQUEST)).rejects.toMatchObject({ code: 'not_configured' });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      config.ai.geminiApiKey = saved;
    }
  });

  it('ai.client refuses to run with AI_MODE=off, and runs with free_anonymized or paid (production too)', async () => {
    const saved = { key: config.ai.geminiApiKey, env: config.nodeEnv, mode: config.ai.mode };
    Object.assign(config, { nodeEnv: 'production' });
    config.ai.geminiApiKey = 'test-key';
    try {
      config.ai.mode = 'off';
      await expect(aiClient.generateJson(REQUEST)).rejects.toMatchObject({ code: 'not_configured' });
      expect(fetchMock).not.toHaveBeenCalled();
      for (const mode of ['free_anonymized', 'paid'] as const) {
        config.ai.mode = mode;
        fetchMock.mockResolvedValueOnce(ok([{ text: '{}' }]));
        await expect(aiClient.generateJson(REQUEST)).resolves.toMatchObject({ text: '{}' });
      }
    } finally {
      Object.assign(config, { nodeEnv: saved.env });
      config.ai.geminiApiKey = saved.key;
      config.ai.mode = saved.mode;
    }
  });
});
