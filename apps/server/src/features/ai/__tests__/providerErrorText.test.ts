import { describe, it, expect } from 'vitest';
import { PROVIDER_ERROR_MAX_CHARS, describeProviderFailure, scrubProviderText } from '../providerErrorText';

describe('provider error text', () => {
  it('keeps the status and Google\'s words', () => {
    expect(describeProviderFailure(400, 'FAILED_PRECONDITION', 'User location is not supported for the API use.')).toBe(
      '400 FAILED_PRECONDITION: User location is not supported for the API use.',
    );
    expect(describeProviderFailure(503, undefined, undefined)).toBe('503');
  });

  it('removes keys, key params, token-like ids, emails and long quoted request parts', () => {
    const text = scrubProviderText(
      'bad AIzaSyA1234567890abcdefghijklmnop key=secret123 id a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6 by noa@example.com at "' +
        'my name is Dana and I have a knee injury since 2020 please" ok',
    );
    expect(text).not.toMatch(/AIza|secret123|a1b2c3d4|noa@example|Dana/);
    expect(text).toContain('[key]');
    expect(text).toContain('[email]');
  });

  it('keeps plain metric names and cuts to 200 characters', () => {
    expect(scrubProviderText('Quota exceeded for generate_content_free_tier_requests')).toContain('generate_content_free_tier_requests');
    expect(scrubProviderText('y '.repeat(300)).length).toBe(PROVIDER_ERROR_MAX_CHARS);
  });
});
