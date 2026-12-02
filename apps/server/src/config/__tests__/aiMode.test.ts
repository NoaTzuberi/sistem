import { describe, it, expect, vi } from 'vitest';
import { parseAiMode } from '../aiMode';

describe('AI_MODE', () => {
  it('takes off | free_anonymized | paid as given, in any environment', () => {
    for (const mode of ['off', 'free_anonymized', 'paid']) {
      expect(parseAiMode(mode, undefined, 'production')).toBe(mode);
      expect(parseAiMode(` ${mode} `, 'true', 'development')).toBe(mode);
    }
  });

  it('forgives case, spaces, hyphens and pasted quotes (Render dashboard values)', () => {
    for (const value of ['Free_Anonymized', ' free_anonymized\n', 'free-anonymized', '"free_anonymized"', "'FREE ANONYMIZED'"]) {
      expect(parseAiMode(value, undefined, 'production')).toBe('free_anonymized');
    }
    expect(parseAiMode(undefined, ' TRUE ', 'production')).toBe('paid');
  });

  it('keeps AI_PAID_TIER=true working as paid when AI_MODE is not set', () => {
    expect(parseAiMode(undefined, 'true', 'production')).toBe('paid');
    expect(parseAiMode('', 'false', 'production')).toBe('off');
  });

  it('is off in production until it is set; dev keeps the anonymized free tier', () => {
    expect(parseAiMode(undefined, undefined, 'production')).toBe('off');
    expect(parseAiMode(undefined, undefined, 'development')).toBe('free_anonymized');
  });

  it('turns the AI off on an unknown value (a typo never opens it)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(parseAiMode('free', undefined, 'development')).toBe('off');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
