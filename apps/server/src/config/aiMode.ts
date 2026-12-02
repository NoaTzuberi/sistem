/**
 * AI_MODE (PRD §14): who may get AI drafts and on what terms.
 * - off: no AI drafts.
 * - free_anonymized: the Gemini free tier with the anonymized payload (features/ai/aiPrivacy.ts) — Google may use
 *   what is sent to improve its products, so nothing that identifies her is sent.
 * - paid: a paid tier whose terms exclude training on our data (the payload is the same anonymized one today).
 * AI_PAID_TIER=true is the older switch and still means `paid`. Unset: off in production, free_anonymized elsewhere
 * (dev keeps working as before).
 */
export const AI_MODES = ['off', 'free_anonymized', 'paid'] as const;
export type AiMode = (typeof AI_MODES)[number];

/** "Free_Anonymized", " free-anonymized ", '"free_anonymized"' (quotes pasted into the dashboard) → free_anonymized. */
function normalize(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function parseAiMode(value: string | undefined, paidTier: string | undefined, nodeEnv: string): AiMode {
  const wanted = normalize(value);
  if (wanted) {
    if ((AI_MODES as readonly string[]).includes(wanted)) return wanted as AiMode;
    console.warn(`[ai] AI_MODE "${wanted}" is not one of ${AI_MODES.join(' | ')}: AI drafts are off.`);
    return 'off';
  }
  if (normalize(paidTier) === 'true') return 'paid';
  return nodeEnv === 'production' ? 'off' : 'free_anonymized';
}
