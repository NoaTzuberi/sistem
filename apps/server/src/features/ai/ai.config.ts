import { config } from '../../config/env';
import { msg, type ServerMessage } from '../../i18n';

// One place for every AI setting. The provider is Google Gemini; AI_MODE (config/aiMode.ts, PRD §14) says whether
// it runs. What is sent about a trainee: features/ai/aiPrivacy.ts. Switching provider = a new file behind ai.client.ts.

export const AI_CONFIG = {
  /** AI_MODEL overrides. Supports structured JSON output (responseJsonSchema). */
  model: config.ai.model || 'gemini-3.8-flash',
  /**
   * Tried when the main model is overloaded, out of its daily free quota, or declines.
   * Free-tier quotas are counted per model, so a second model really is a second chance.
   * AI_FALLBACK_MODEL overrides; 'none' turns the fallback off.
   */
  fallbackModel: config.ai.fallbackModel === 'none' ? null : config.ai.fallbackModel || 'gemini-3.5-flash-lite',
  thinkingLevel: 'medium' as 'low' | 'medium' | 'high',
  maxOutputTokens: 32_768,
  requestTimeoutMs: 180_000,
  /** Provider retries per model for 429 (per minute) / 5xx / network errors, with backoff. */
  maxProviderRetries: 3,
  backoffBaseMs: 2_000,
  backoffMaxMs: 60_000,
  /** Model attempts per recommendation: the first + retries that send back the issues. */
  maxAttempts: 3,
  /** A recommendation still running after this long is treated as interrupted. */
  staleAfterMs: 10 * 60 * 1000,
} as const;

/** Why the AI can't run on this server (a log-friendly code), or null when it can. */
export type AiRefusal = 'missing_key' | 'mode_off';

export function aiRefusal(): AiRefusal | null {
  if (!config.ai.geminiApiKey) return 'missing_key';
  // AI_MODE=off (the production default until it is set). free_anonymized and paid both run.
  if (config.ai.mode === 'off') return 'mode_off';
  return null;
}

/** Why the AI can't run on this server, for the coach's screen, or null when it can. */
export function aiUnavailableReason(): ServerMessage | null {
  const refusal = aiRefusal();
  if (refusal === 'missing_key') return msg('ai_not_configured');
  if (refusal === 'mode_off') return msg('ai_off');
  return null;
}

/**
 * One line in the server log for every AI request refused before the provider (Render logs: search "[ai] refused").
 * `where`: what asked (coach_request / onboarding / client). Never the key.
 */
export function logAiRefusal(where: string): void {
  const refusal = aiRefusal();
  if (!refusal) return;
  console.warn(`[ai] refused: ${refusal} (mode=${config.ai.mode}, key=${config.ai.geminiApiKey ? 'set' : 'missing'}, from=${where})`);
}

/** Safe to show anyone (GET /api/health): the mode, whether a key is set, the model names. Never the key. */
export function aiStatus() {
  return {
    mode: config.ai.mode,
    keyConfigured: Boolean(config.ai.geminiApiKey),
    model: AI_CONFIG.model,
    fallbackModel: AI_CONFIG.fallbackModel,
    available: aiRefusal() === null,
    refused: aiRefusal(),
  };
}
