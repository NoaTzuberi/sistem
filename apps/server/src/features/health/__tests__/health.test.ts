import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { config } from '../../../config/env';
import { startApiTestClient } from '../../../testing/apiTestClient';
import type { ApiTestClient } from '../../../testing/apiTestClient';
import { aiClient } from '../../ai/ai.client';
import { AI_CONFIG } from '../../ai/ai.config';

let api: ApiTestClient;

describe('GET /api/health', () => {
  beforeAll(async () => {
    api = await startApiTestClient();
  });

  afterAll(async () => {
    await api.close();
  });

  it('says how the AI is set — mode, key yes / no, model — and never the key', async () => {
    const saved = { key: config.ai.geminiApiKey, mode: config.ai.mode };
    try {
      config.ai.geminiApiKey = 'secret-test-key-123';
      config.ai.mode = 'free_anonymized';
      const on = await api.request<{ ok: boolean; ai: Record<string, unknown> }>('GET', '/health');
      expect(on.status).toBe(200);
      expect(on.body).toMatchObject({
        ok: true,
        ai: { mode: 'free_anonymized', keyConfigured: true, model: AI_CONFIG.model, available: true, refused: null },
      });
      expect(JSON.stringify(on.body)).not.toContain('secret-test-key-123');

      config.ai.geminiApiKey = '';
      const noKey = await api.request<{ ai: Record<string, unknown> }>('GET', '/health');
      expect(noKey.body.ai).toMatchObject({ keyConfigured: false, available: false, refused: 'missing_key' });

      config.ai.geminiApiKey = 'secret-test-key-123';
      config.ai.mode = 'off';
      const off = await api.request<{ ai: Record<string, unknown> }>('GET', '/health');
      expect(off.body.ai).toMatchObject({ mode: 'off', available: false, refused: 'mode_off' });
    } finally {
      config.ai.geminiApiKey = saved.key;
      config.ai.mode = saved.mode;
    }
  });

  it('logs one "[ai] refused" line when a request is refused before the provider (no key in it)', async () => {
    const saved = { key: config.ai.geminiApiKey, mode: config.ai.mode };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      config.ai.geminiApiKey = 'secret-test-key-123';
      config.ai.mode = 'off';
      await expect(aiClient.generateJson({ system: 's', messages: [], schema: {} })).rejects.toMatchObject({ code: 'not_configured' });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toBe('[ai] refused: mode_off (mode=off, key=set, from=client)');
    } finally {
      warn.mockRestore();
      config.ai.geminiApiKey = saved.key;
      config.ai.mode = saved.mode;
    }
  });
});
